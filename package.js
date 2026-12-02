{"name": "Criwe",
  "version": "0.4.0",
  "description": "Criwe Music Player",
  "homepage": "https://linux.krd"
  "main": "debian-app/main.cjs",
  "author": "Kurd Linux contributors",
  "license": "GPL3",
  "scripts": {
    "start": "electron .",
    "build-deb": "electron-builder --linux deb --x64"
  },
  "devDependencies": {
    "electron": "^45.5.0",
    "electron-builder": "^26.18.0"
  },
  "build": {
    "appId": "krd.linux.deng",
    "productName": "Criwe",
    "directories": {
      "output": "dist"
    },
    "files": [
      "index.html",
      "sw.js",
      "manifest.webmanifest",
      "icons/**/*",
      "vendor/**/*",
      "debian-app/main.cjs",
      "package.json"
    ],
    "linux": {
      "target": [
        "deb"
      ],
      "category": "AudioVideo",
      "icon": "icons/icon.png",
      "maintainer": "Kurd Linux contributors",
      "synopsis": "Kurdish Sorani music player",
      "description": "جریوە - local music player with playlists and equalizer"
    }
  }
}
