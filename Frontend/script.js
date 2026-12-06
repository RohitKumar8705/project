
const videoUrl = document.getElementById("videoUrl");
const fetchBtn = document.getElementById("fetchBtn");
const downloadBtn = document.getElementById("downloadBtn");
const statusBox = document.getElementById("status");

const videoInfo = document.getElementById("videoInfo");
const thumbnail = document.getElementById("thumbnail");
const videoTitle = document.getElementById("videoTitle");
const videoDuration = document.getElementById("videoDuration");

// Fetch video information
fetchBtn.addEventListener("click", async () => {

    const url = videoUrl.value.trim();

    if (!url) {
        statusBox.textContent = "Please enter a YouTube URL.";
        return;
    }

    fetchBtn.disabled = true;
    fetchBtn.textContent = "Loading...";
    statusBox.textContent = "Fetching video information...";

    downloadBtn.disabled = true;
    videoInfo.classList.add("hidden");

    try {

        const response = await fetch(`${API_BASE_URL}/api/info`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ url })
        });

        const data = await response.json();

        console.log("Backend Response:", data);
        
        if (!response.ok) {
            throw new Error(data.error || "Unable to fetch video.");
        }

        thumbnail.src = data.thumbnail;
        videoTitle.textContent = data.title;

        const minutes = Math.floor((data.duration || 0) / 60);
        const seconds = (data.duration || 0) % 60;

        videoDuration.textContent =
            `Duration: ${minutes}:${String(seconds).padStart(2, "0")}`;

        videoInfo.classList.remove("hidden");
        downloadBtn.disabled = false;

        statusBox.textContent = "Video information loaded successfully!";

    } catch (error) {

        statusBox.textContent = error.message;

    } finally {

        fetchBtn.disabled = false;
        fetchBtn.textContent = "Fetch";
    }
});


// Download audio
downloadBtn.addEventListener("click", async () => {

    const url = videoUrl.value.trim();
    const quality = document.getElementById("quality").value;

    downloadBtn.disabled = true;
    downloadBtn.textContent = "Processing...";
    statusBox.textContent = "Please wait while audio is processing...";

    try {

        const response = await fetch(`${API_BASE_URL}/api/download`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                url: url,
                quality: quality
            })
        });

        if (!response.ok) {

            const error = await response.json();
            throw new Error(error.error || "Download failed.");
        }

        const blob = await response.blob();

        const disposition = response.headers.get("Content-Disposition");

        let filename = "Downloaded_Audio.mp3";

        if (disposition) {
            const match = disposition.match(/filename="?([^"]+)"?/i);
            if (match) filename = match[1];
        }

        const objectUrl = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = objectUrl;
        link.download = filename;

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(objectUrl);

        statusBox.textContent = "Audio downloaded successfully!";

    } catch (error) {

        statusBox.textContent = error.message;

    } finally {

        downloadBtn.disabled = false;
        downloadBtn.textContent = "↓ Download MP3";
    }
});


// Dark and light theme
document.getElementById("themeBtn").addEventListener("click", () => {

    document.body.classList.toggle("dark");

    const darkMode = document.body.classList.contains("dark");

    localStorage.setItem("audioTheme", darkMode ? "dark" : "light");

    document.getElementById("themeBtn").textContent =
        darkMode ? "☀️" : "🌙";
});


// Restore saved theme
if (localStorage.getItem("audioTheme") === "dark") {

    document.body.classList.add("dark");

    document.getElementById("themeBtn").textContent = "☀️";
}
