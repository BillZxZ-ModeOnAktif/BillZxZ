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
  if (username.length < 3)
    return res.status(400).json({ error: 'Username minimal 3 karakter' });
  if (password.length < 6)
    return res.status(400).json({ error: 'Password minimal 6 karakter' });
  if (!/^[a-zA-Z0-9_]+$/.test(username))
    return res.status(400).json({ error: 'Username hanya huruf, angka, underscore' });

  const { data: existing } = await supabase
    .from('users').select('id').eq('username', username).limit(1);

  if (existing && existing.length > 0)
    return res.status(409).json({ error: 'Username sudah dipakai, coba yang lain' });

  const hashed = await bcrypt.hash(password, 10);

  const { data: user, error } = await supabase
    .from('users')
    .insert({ username, password_hash: hashed })
    .select('id, username')
    .single();

  if (error) {
    console.error(error);
    return res.status(500).json({ error: 'Gagal mendaftar, coba lagi' });
  }

  const token = jwt.sign(
    { id: user.id, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

  // Discord Webhook — Register notification (keren!)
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
            title: '🎉 Pengguna Baru Terdaftar!',
            description: `**${user.username}** baru saja bergabung di **BillZxZ Store** 🚀`,
            color: 0x059669,
            fields: [
              { name: '👤 Username', value: `\`${user.username}\``, inline: true },
              { name: '🕐 Waktu Daftar', value: timeStr, inline: true },
              { name: '🆔 User ID', value: `\`${user.id.slice(0,8)}…\``, inline: true },
              { name: '🔐 Auth', value: 'Password di-hash dengan bcrypt 10 rounds ✅', inline: false },
            ],
            footer: { text: 'BillZxZ Store • Registration System' },
            timestamp: now.toISOString(),
            thumbnail: { url: 'https://i.imgur.com/AfFp7pu.png' },
          }]
        })
      });
    }
  } catch (_) {}

  return res.status(201).json({ token, user: { id: user.id, username: user.username } });
};
