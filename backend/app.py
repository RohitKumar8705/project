
import os
import re
import shutil
import tempfile

import yt_dlp
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS

app = Flask(__name__)

CORS(app, resources={
    r"/api/*": {
        "origins": [
            "http://127.0.0.1:5500",
            "http://localhost:5500",
            "https://project-hh4p.onrender.com"
        ]
    }
})
def validate_url(url):
    pattern = r"^(https?://)?(www\.)?(youtube\.com|youtu\.be)/"
    return bool(re.match(pattern, url, re.IGNORECASE))



@app.route("/api/info", methods=["POST"])
def get_video_info():

    data = request.get_json(silent=True) or {}
    url = str(data.get("url", "")).strip()

    print("Received URL:", url)

    if not validate_url(url):
        print("Invalid YouTube URL:", url)
        return jsonify({
            "error": "Invalid YouTube URL"
        }), 400

    try:
        options = {
            "quiet": False,
            "no_warnings": False,
            "noplaylist": True,
            "skip_download": True
        }

        with yt_dlp.YoutubeDL(options) as ydl:
            info = ydl.extract_info(url, download=False)

        return jsonify({
            "title": info.get("title"),
            "thumbnail": info.get("thumbnail"),
            "duration": info.get("duration"),
            "success": True
        })

    except Exception as e:

        print("YT-DLP ERROR:", str(e))

        app.logger.exception("Video information extraction failed")

        return jsonify({
            "error": str(e)
        }), 400

@app.route("/api/download", methods=["POST"])
def download_audio():

    data = request.get_json(silent=True) or {}

    url = data.get("url", "").strip()
    quality = str(data.get("quality", "192"))

    if not validate_url(url):
        return jsonify({"error": "Invalid YouTube URL"}), 400

    if quality not in ["128", "192", "256", "320"]:
        return jsonify({"error": "Invalid audio quality"}), 400

    temp_dir = tempfile.mkdtemp()

    try:
        options = {
            "format": "bestaudio/best",
            "outtmpl": os.path.join(temp_dir, "%(title).150B.%(ext)s"),
            "noplaylist": True,
            "quiet": True,
            "no_warnings": True,
            "max_filesize": 100 * 1024 * 1024,
            "postprocessors": [
                {
                    "key": "FFmpegExtractAudio",
                    "preferredcodec": "mp3",
                    "preferredquality": quality
                },
                {
                    "key": "FFmpegMetadata"
                }
            ]
        }

        with yt_dlp.YoutubeDL(options) as ydl:
            ydl.download([url])

        files = [
            f for f in os.listdir(temp_dir)
            if f.lower().endswith(".mp3")
        ]

        if not files:
            raise Exception("MP3 file not generated")

        file_path = os.path.join(temp_dir, files[0])

        response = send_file(
            file_path,
            mimetype="audio/mpeg",
            as_attachment=True,
            download_name=files[0]
        )

        response.call_on_close(
            lambda: shutil.rmtree(temp_dir, ignore_errors=True)
        )

        return response

    except Exception:
        shutil.rmtree(temp_dir, ignore_errors=True)

        return jsonify({
            "error": "Audio download failed. Please try again."
        }), 500


@app.route("/")
def home():
    return jsonify({"message": "YouTube Downloader API is running"})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
