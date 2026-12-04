const { describe, it, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const pool = require('../src/db');
const authCtrl = require('../src/controllers/authController');
const adminCtrl = require('../src/controllers/adminController');

function makeRes() {
  const res = { statusCode: 200, body: null };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data) => {
    res.body = data;
    return res;
  };
  return res;
}

describe('Admin Users Overview & User Profile Edit Test Suite', () => {
  const originalExecute = pool.execute;

  afterEach(() => {
    pool.execute = originalExecute;
  });

  it('Admin getUsersOverview returns user counts and per-user service usage without exposing documents or passwords', async () => {
    pool.execute = async (sql) => {
      if (sql.includes('FROM users')) {
        return [
          [
            {
              id: 1,
              fullName: 'Ibrahim',
              phone: '01812413180',
              email: 'ibrahim@example.com',
              preferredLanguage: 'bn',
              role: 'citizen',
              lastLoginAt: null,
              createdAt: '2026-12-01',
            },
            {
              id: 3,
              fullName: 'Sahajjo Admin',
              phone: '01700000000',
              email: 'admin@sahajjo.gov.bd',
              preferredLanguage: 'bn',
              role: 'admin',
              lastLoginAt: null,
              createdAt: '2026-12-04',
            },
          ],
        ];
      }
      if (sql.includes('FROM service_requests')) {
        return [
          [
            {
              id: 10,
              userId: 1,
              status: 'processed',
              aiDiagnosis: JSON.stringify({
                serviceId: 3,
                serviceName: 'Passport Services',
                serviceNameBn: 'পাসপোর্ট সেবা',
              }),
              createdAt: '2026-12-02',
            },
            {
              id: 11,
              userId: 1,
              status: 'refined',
              aiDiagnosis: JSON.stringify({
                serviceId: 3,
                serviceName: 'Passport Services',
                serviceNameBn: 'পাসপোর্ট সেবা',
              }),
              createdAt: '2026-12-03',
            },
          ],
        ];
      }
      return [[]];
    };

    const res = makeRes();
    await adminCtrl.getUsersOverview({}, res, (err) => {
      throw err;
    });

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.summary.totalUsers, 2);
    assert.equal(res.body.summary.citizenCount, 1);
    assert.equal(res.body.summary.adminCount, 1);
    assert.equal(res.body.summary.totalRequests, 2);
    assert.equal(res.body.summary.serviceBreakdown[0].serviceId, 3);
    assert.equal(res.body.summary.serviceBreakdown[0].count, 2);
    assert.equal(res.body.summary.serviceBreakdown[0].users.length, 1);
    assert.equal(res.body.summary.serviceBreakdown[0].users[0].fullName, 'Ibrahim');
    assert.equal(res.body.summary.serviceBreakdown[0].users[0].phone, '01812413180');
    assert.equal(res.body.summary.serviceBreakdown[0].users[0].count, 2);

    const citizen = res.body.users.find((u) => u.id === 1);
    assert.equal(citizen.requestCount, 2);
    assert.equal(citizen.servicesUsed[0].serviceNameEn, 'Passport Services');
    assert.equal(citizen.password_hash, undefined);
    assert.equal(citizen.documents, undefined);
  });

  it('Admin getUsersOverview works offline when MySQL is unavailable', async () => {
    pool.execute = async () => {
      throw new Error('MySQL offline');
    };
    const res = makeRes();
    await adminCtrl.getUsersOverview({}, res, (err) => {
      throw err;
    });
    assert.equal(res.statusCode, 200);
    assert.ok(res.body.summary);
    assert.ok(Array.isArray(res.body.users));
  });

  describe('authCtrl.updateProfile', () => {
    let storedUser;

    beforeEach(async () => {
      const hash = await bcrypt.hash('OldPass@123', 4);
      storedUser = {
        id: 1,
        full_name: 'Ibrahim',
        phone: '01812413180',
        email: 'old@example.com',
        password_hash: hash,
        preferred_language: 'bn',
        role: 'citizen',
        created_at: '2026-12-01',
      };
    });

    it('updates fullName, phone, email, language, and optional password', async () => {
      pool.execute = async (sql, params) => {
        if (sql.includes('SELECT * FROM users WHERE id = ?')) {
          return [[storedUser]];
        }
        if (sql.includes('SELECT id, phone, email FROM users WHERE id <> ?')) {
          return [[]];
        }
        if (sql.includes('UPDATE users')) {
          storedUser = {
            ...storedUser,
            full_name: params[0],
            phone: params[1],
            email: params[2],
            preferred_language: params[3],
            password_hash: params[4],
          };
          return [{ affectedRows: 1 }];
        }
        return [[]];
      };

      const res = makeRes();
      await authCtrl.updateProfile(
        {
          user: { id: 1, role: 'citizen' },
          body: {
            fullName: 'Ibrahim Khalil',
            phone: '01812413181',
            email: 'new@example.com',
            preferredLanguage: 'en',
            currentPassword: 'OldPass@123',
            newPassword: 'NewPass@123',
          },
        },
        res,
        (err) => {
          throw err;
        }
      );

      assert.equal(res.statusCode, 200);
      assert.equal(res.body.user.fullName, 'Ibrahim Khalil');
      assert.equal(res.body.user.phone, '01812413181');
      assert.equal(res.body.user.email, 'new@example.com');
      assert.equal(res.body.user.preferredLanguage, 'en');
      assert.equal(await bcrypt.compare('NewPass@123', storedUser.password_hash), true);
    });

    it('rejects duplicate phone/email with 409', async () => {
      pool.execute = async (sql) => {
        if (sql.includes('SELECT * FROM users WHERE id = ?')) return [[storedUser]];
        if (sql.includes('SELECT id, phone, email FROM users WHERE id <> ?')) {
          return [[{ id: 2, phone: '01812343435', email: null }]];
        }
        return [[]];
      };

      const res = makeRes();
      await authCtrl.updateProfile(
        {
          user: { id: 1 },
          body: { fullName: 'Ibrahim', phone: '01812343435', email: '' },
        },
        res,
        (err) => {
          throw err;
        }
      );

      assert.equal(res.statusCode, 409);
    });
  });
});
