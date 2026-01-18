const express = require('express');
const { execSync, spawn } = require('child_process');
const cors = require('cors'); // Tambahkan cors agar bisa diakses dari web/vercel
const app = express();

// Railway menggunakan variabel PORT
const PORT = process.env.PORT || 3000;

// Path yt-dlp di Railway (setelah diinstal via Dockerfile)
const YTDLP_PATH = "yt-dlp"; 

app.use(cors());

app.get('/download/youtube', async (req, res) => {
    const videoURL = req.query.url;

    if (!videoURL) {
        return res.status(400).json({ status: 400, error: 'URL harus diisi' });
    }

    try {
        // 1. Ambil Metadata
        const metadataRaw = execSync(`${YTDLP_PATH} --dump-json --no-warnings "${videoURL}"`);
        const metadata = JSON.parse(metadataRaw);

        // Mengambil hostname otomatis (misal: proyek.up.railway.app)
        const host = req.get('host');
        const protocol = req.protocol === 'http' && host.includes('railway') ? 'https' : req.protocol;
        const baseURL = `${protocol}://${host}`;

        // 2. Susun Response JSON
        const responseData = {
            status: 200,
            title: metadata.title,
            channel_yt: metadata.uploader,
            like: metadata.like_count || 0,
            comment: metadata.comment_count || 0,
            thumbnail: metadata.thumbnail,
            audio_url: `${baseURL}/stream?url=${encodeURIComponent(videoURL)}&type=audio`,
            video_url: `${baseURL}/stream?url=${encodeURIComponent(videoURL)}&type=video`
        };

        res.json(responseData);

    } catch (err) {
        console.error("Metadata Error:", err.message);
        res.status(500).json({ status: 500, error: 'Gagal mengambil informasi video.' });
    }
});

app.get('/stream', async (req, res) => {
    const { url, type } = req.query;
    if (!url) return res.status(400).send('URL missing');

    try {
        // Ambil judul untuk nama file
        const titleRaw = execSync(`${YTDLP_PATH} --get-title --no-warnings "${url}"`);
        const cleanTitle = titleRaw.toString().trim().replace(/[^\w\s]/gi, '');

        let args = [];
        if (type === 'audio') {
            args = ['-q', '--no-warnings', '-f', 'bestaudio', '--extract-audio', '--audio-format', 'mp3', '-o', '-', url];
            res.header('Content-Type', 'audio/mpeg');
            res.header('Content-Disposition', `attachment; filename="${cleanTitle}.mp3"`);
        } else {
            args = ['-q', '--no-warnings', '-f', 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best', '-o', '-', url];
            res.header('Content-Type', 'video/mp4');
            res.header('Content-Disposition', `attachment; filename="${cleanTitle}.mp4"`);
        }

        const ytDlp = spawn(YTDLP_PATH, args);
        ytDlp.stdout.pipe(res);

        req.on('close', () => {
            ytDlp.kill();
        });

    } catch (err) {
        res.status(500).send('Error streaming content');
    }
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`API YouTube Ready on port ${PORT}`);
});

