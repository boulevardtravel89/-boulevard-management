const express = require('express');
const crypto = require('crypto');
const {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} = require('@simplewebauthn/server');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { authenticate, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

const challenges = new Map();

const RP_NAME = 'Boulevard Travels';

function getRpId(req) {
  return process.env.WEBAUTHN_RP_ID || req.hostname;
}

function getOrigin(req) {
  return process.env.WEBAUTHN_ORIGIN || `${req.protocol}://${req.get('host')}`;
}

router.post('/register-options', authenticate, async (req, res) => {
  try {
    const userCreds = await db.all(
      'SELECT credential_id, transports FROM webauthn_credentials WHERE user_id = $1',
      [req.user.id]
    );

    const options = await generateRegistrationOptions({
      rpName: RP_NAME,
      rpID: getRpId(req),
      userID: String(req.user.id),
      userName: req.user.email,
      userDisplayName: req.user.name,
      attestationType: 'none',
      excludeCredentials: userCreds.map(c => ({
        id: Buffer.from(c.credential_id, 'base64url'),
        type: 'public-key',
        transports: c.transports ? JSON.parse(c.transports) : undefined,
      })),
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'preferred',
        residentKey: 'preferred',
      },
    });

    challenges.set(`reg_${req.user.id}`, options.challenge);
    setTimeout(() => challenges.delete(`reg_${req.user.id}`), 300000);

    res.json(options);
  } catch (err) {
    console.error('WebAuthn register options error:', err);
    res.status(500).json({ error: 'خطأ في إعداد البصمة' });
  }
});

router.post('/register-verify', authenticate, async (req, res) => {
  try {
    const expectedChallenge = challenges.get(`reg_${req.user.id}`);
    if (!expectedChallenge) {
      return res.status(400).json({ error: 'انتهت صلاحية الطلب' });
    }

    const verification = await verifyRegistrationResponse({
      response: req.body,
      expectedChallenge,
      expectedOrigin: getOrigin(req),
      expectedRPID: getRpId(req),
    });

    if (verification.verified && verification.registrationInfo) {
      const { credentialID, credentialPublicKey, counter } = verification.registrationInfo;

      await db.run(
        `INSERT INTO webauthn_credentials (user_id, credential_id, public_key, counter, transports)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          req.user.id,
          Buffer.from(credentialID).toString('base64url'),
          Buffer.from(credentialPublicKey).toString('base64url'),
          counter,
          JSON.stringify(req.body.response?.transports || []),
        ]
      );

      challenges.delete(`reg_${req.user.id}`);
      res.json({ verified: true });
    } else {
      res.status(400).json({ error: 'فشل التحقق من البصمة' });
    }
  } catch (err) {
    console.error('WebAuthn register verify error:', err);
    res.status(500).json({ error: 'خطأ في التحقق' });
  }
});

router.post('/login-options', async (req, res) => {
  try {
    const { email } = req.body;

    let allowCredentials = [];
    let userId = null;

    if (email) {
      const user = await db.get('SELECT id FROM users WHERE email = $1 AND is_active = TRUE', [email]);
      if (user) {
        userId = user.id;
        const creds = await db.all(
          'SELECT credential_id, transports FROM webauthn_credentials WHERE user_id = $1',
          [user.id]
        );
        allowCredentials = creds.map(c => ({
          id: Buffer.from(c.credential_id, 'base64url'),
          type: 'public-key',
          transports: c.transports ? JSON.parse(c.transports) : undefined,
        }));
      }
    }

    const options = await generateAuthenticationOptions({
      rpID: getRpId(req),
      userVerification: 'preferred',
      allowCredentials,
    });

    const challengeKey = userId ? `auth_${userId}` : `auth_${options.challenge}`;
    challenges.set(challengeKey, { challenge: options.challenge, userId });
    setTimeout(() => challenges.delete(challengeKey), 300000);

    res.json({ ...options, _challengeKey: challengeKey });
  } catch (err) {
    console.error('WebAuthn login options error:', err);
    res.status(500).json({ error: 'خطأ في إعداد الدخول' });
  }
});

router.post('/login-verify', async (req, res) => {
  try {
    const { _challengeKey } = req.body;
    const challengeData = challenges.get(_challengeKey);
    if (!challengeData) {
      return res.status(400).json({ error: 'انتهت صلاحية الطلب' });
    }

    const credentialIdBase64 = Buffer.from(req.body.rawId, 'base64').toString('base64url');

    const storedCred = await db.get(
      'SELECT * FROM webauthn_credentials WHERE credential_id = $1',
      [credentialIdBase64]
    );

    if (!storedCred) {
      return res.status(400).json({ error: 'بصمة غير معروفة' });
    }

    const user = await db.get('SELECT * FROM users WHERE id = $1', [storedCred.user_id]);
    if (!user || !user.is_active) {
      return res.status(403).json({ error: 'الحساب معطل' });
    }

    const verification = await verifyAuthenticationResponse({
      response: req.body,
      expectedChallenge: challengeData.challenge,
      expectedOrigin: getOrigin(req),
      expectedRPID: getRpId(req),
      authenticator: {
        credentialID: Buffer.from(storedCred.credential_id, 'base64url'),
        credentialPublicKey: Buffer.from(storedCred.public_key, 'base64url'),
        counter: storedCred.counter,
      },
    });

    if (verification.verified) {
      await db.run(
        'UPDATE webauthn_credentials SET counter = $1 WHERE id = $2',
        [verification.authenticationInfo.newCounter, storedCred.id]
      );

      const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '365d' });

      await db.run('UPDATE users SET is_online = TRUE, last_seen = NOW() WHERE id = $1', [user.id]);
      await db.run('INSERT INTO activity_log (user_id, action, details) VALUES ($1, $2, $3)',
        [user.id, 'biometric_login', 'دخول بالبصمة']);

      challenges.delete(_challengeKey);

      const { password: _, ...userWithoutPassword } = user;
      res.json({ verified: true, token, user: userWithoutPassword });
    } else {
      res.status(400).json({ error: 'فشل التحقق' });
    }
  } catch (err) {
    console.error('WebAuthn login verify error:', err);
    res.status(500).json({ error: 'خطأ في التحقق' });
  }
});

router.get('/has-credentials', authenticate, async (req, res) => {
  try {
    const cred = await db.get(
      'SELECT id FROM webauthn_credentials WHERE user_id = $1',
      [req.user.id]
    );
    res.json({ hasCredentials: !!cred });
  } catch (err) {
    res.status(500).json({ error: 'خطأ' });
  }
});

router.post('/check-email', async (req, res) => {
  try {
    const { email } = req.body;
    const user = await db.get('SELECT id, is_active FROM users WHERE email = $1', [email]);
    if (!user || !user.is_active) {
      return res.json({ hasBiometric: false });
    }
    const cred = await db.get('SELECT id FROM webauthn_credentials WHERE user_id = $1', [user.id]);
    res.json({ hasBiometric: !!cred });
  } catch (err) {
    res.status(500).json({ error: 'خطأ' });
  }
});

module.exports = router;
