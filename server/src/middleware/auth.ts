const firebaseAuth = require('../config/firebase');
const prisma = require('../config/prisma');

async function getUserFromRequest(req: { headers: { authorization: string; }; }) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;

  try {
    const decoded = await firebaseAuth.verifyIdToken(header.slice(7));
    const user = await prisma.user.findUnique({
      where: { firebaseUid: decoded.uid },
    });
    return user?.isActive ? user : null;
  } catch {
    return null;
  }
}

module.exports = { getUserFromRequest };