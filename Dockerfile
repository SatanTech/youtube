# Gunakan image Node.js sebagai dasar
FROM node:20

# Instal Python3 dan FFmpeg (kebutuhan utama yt-dlp)
RUN apt-get update && apt-get install -y python3 ffmpeg curl

# Instal yt-dlp standalone
RUN curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux -o /usr/local/bin/yt-dlp && \
    chmod a+rx /usr/local/bin/yt-dlp

# Set working directory
WORKDIR /app

# Salin package.json dan instal dependensi
COPY package.json .
RUN npm install

# Salin seluruh kode aplikasi
COPY . .

# Expose port yang digunakan aplikasi
EXPOSE 3000

# Jalankan aplikasi
CMD ["node", "yt.js"]
