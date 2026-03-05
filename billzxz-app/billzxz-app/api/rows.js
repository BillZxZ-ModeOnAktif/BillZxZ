const { createClient } = require('@supabase/supabase-js');
const jwt = require('jsonwebtoken');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

function verifyToken(req) {
  const auth = req.headers.authorization || '';
  const token = auth.replace('Bearer ', '');
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

function fmt(n) {
  if (n === null || n === undefined || isNaN(n)) return '—';
  return 'Rp ' + Number(n * 1000).toLocaleString('id-ID');
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const user = verifyToken(req);
  if (!user) return res.status(401).json({ error: 'Tidak terautentikasi' });

  // GET — ambil semua baris user
  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('rows')
      .select('*')
      .eq('user_id', user.id)
      .order('position', { ascending: true });

    if (error) return res.status(500).json({ error: 'Gagal memuat data' });
    return res.status(200).json(data);
  }

  // POST — simpan/sync semua baris (replace all)
  if (req.method === 'POST') {
    const { rows } = req.body;
    if (!Array.isArray(rows)) return res.status(400).json({ error: 'Data tidak valid' });

    // Delete existing rows
    await supabase.from('rows').delete().eq('user_id', user.id);

    if (rows.length > 0) {
      const toInsert = rows.map((r, i) => ({
        user_id:  user.id,
        position: i,
        nama:     r.nama   || '',
        modal:    r.modal  !== '' && r.modal  !== null ? parseFloat(r.modal)  : null,
        qty:      r.qty    !== '' && r.qty    !== null ? parseFloat(r.qty)    : null,
        harga:    r.harga  !== '' && r.harga  !== null ? parseFloat(r.harga)  : null,
      }));

      const { error } = await supabase.from('rows').insert(toInsert);
      if (error) {
        console.error(error);
        return res.status(500).json({ error: 'Gagal menyimpan data' });
      }
    }

    // Discord Webhook — Data save summary (keren!)
    try {
      const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
      if (webhookUrl && rows.length > 0) {
        // Hitung statistik
        let totalModal = 0, totalPendapatan = 0, totalQty = 0;
        let filledRows = 0;

        for (const r of rows) {
          const m = parseFloat(r.modal) || 0;
          const q = parseFloat(r.qty)   || 0;
          const h = parseFloat(r.harga) || 0;
          if (m || q || h) {
            totalModal      += m * q;
            totalPendapatan += h * q;
            totalQty        += q;
            filledRows++;
          }
        }
        const keuntungan = totalPendapatan - totalModal;
        const margin = totalModal > 0 ? ((keuntungan / totalModal) * 100).toFixed(1) : '0.0';
        const profitColor = keuntungan >= 0 ? 0xF4A623 : 0xE11D48;
        const profitEmoji = keuntungan >= 0 ? '📈' : '📉';

        // Buat daftar item teratas (maks 5)
        const topItems = rows
          .filter(r => r.nama && (parseFloat(r.modal)||0) && (parseFloat(r.qty)||0))
          .slice(0, 5)
          .map((r, i) => {
            const profit = ((parseFloat(r.harga)||0) - (parseFloat(r.modal)||0)) * (parseFloat(r.qty)||0);
            return `\`${i+1}.\` **${r.nama}** — Profit: ${fmt(profit/1000)}`;
          })
          .join('\n') || '_Tidak ada item dengan data lengkap_';

        const now = new Date();
        const timeStr = now.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', hour12: false });

        await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            embeds: [{
              title: `${profitEmoji} Laporan Data Tersimpan`,
              description: `Data penjualan **${user.username}** berhasil disinkronkan ke database!`,
              color: profitColor,
              fields: [
                {
                  name: '📦 Ringkasan Penjualan',
                  value: [
                    `> **Total Baris:** ${rows.length} (${filledRows} terisi)`,
                    `> **Total Qty:** ${totalQty.toLocaleString('id-ID')} unit`,
                  ].join('\n'),
                  inline: false
                },
                {
                  name: '💵 Total Modal',
                  value: fmt(totalModal),
                  inline: true
                },
                {
                  name: '💰 Total Pendapatan',
                  value: fmt(totalPendapatan),
                  inline: true
                },
                {
                  name: `${profitEmoji} Keuntungan Bersih`,
                  value: `**${fmt(keuntungan)}**`,
                  inline: true
                },
                {
                  name: '📊 Margin',
                  value: `**${margin}%**`,
                  inline: true
                },
                {
                  name: '🕐 Waktu Simpan',
                  value: timeStr,
                  inline: true
                },
                {
                  name: '👤 User',
                  value: `\`${user.username}\``,
                  inline: true
                },
                {
                  name: '🛒 Top Items',
                  value: topItems,
                  inline: false
                }
              ],
              footer: { text: 'BillZxZ Store • Auto-Save System • Data dienkripsi aman' },
              timestamp: now.toISOString(),
            }]
          })
        });
      }
    } catch (_) {}

    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
};
