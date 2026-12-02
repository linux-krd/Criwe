# Build Deng Debian package

This adds an Electron desktop wrapper to the existing Deng PWA.

## Build on Debian/Ubuntu

```bash
sudo apt update
sudo apt install -y nodejs npm build-essential
npm install
npm run build-deb
```

The Debian package will be generated in `dist/` (typically `deng-music-player_1.0.0_amd64.deb`).

Install:

```bash
sudo apt install ./dist/*.deb
```

Uninstall (package name may be shown by `dpkg -l | grep deng`):

```bash
sudo apt remove deng-music-player
```

To test the app before packaging:

```bash
npm start
```

This wrapper loads the existing `index.html` locally. The app's existing PWA service worker is not needed for the Electron desktop runtime. Audio files remain in the app's local browser storage as designed.
