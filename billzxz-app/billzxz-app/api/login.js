const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { username, password } = req.body;

  if (!username || !password)
    return res.status(400).json({ error: 'Username dan password wajib diisi' });

  const { data: user, error } = await supabase
    .from('users')
    .select('id, username, password_hash')
    .eq('username', username)
    .single();

  if (error || !user)
    return res.status(401).json({ error: 'Username atau password salah' });

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid)
    return res.status(401).json({ error: 'Username atau password salah' });

  const token = jwt.sign(
    { id: user.id, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

  // Discord Webhook — Login notification
  try {
    const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
    if (webhookUrl) {
      const now = new Date();
      const timeStr = now.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false });
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          embeds: [{
            title: '🔐 User Login',
            description: `**${user.username}** berhasil masuk ke BillZxZ Store`,
            color: 0x2563EB,
            fields: [
              { name: '👤 Username', value: `\`${user.username}\``, inline: true },
              { name: '🕐 Waktu', value: timeStr, inline: true },
              { name: '✅ Status', value: 'Login Berhasil', inline: true },
            ],
            footer: { text: 'BillZxZ Store • Auth System' },
            timestamp: now.toISOString(),
          }]
        })
      });
    }
  } catch (_) {}

  return res.status(200).json({ token, user: { id: user.id, username: user.username } });
};
