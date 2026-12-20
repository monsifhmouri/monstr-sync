# MONSTR SYNC

Convert an image into a WAV file and recover the exact original from that file. Runs entirely in the browser; nothing is uploaded.

## Modes

- **Image to audio** – wraps the image bytes in a checksummed container and writes them as 16-bit PCM samples.
- **Audio to image** – reads the samples back, verifies the checksum and renders the image.

## Container layout

| Offset | Size | Field |
|---|---|---|
| 0 | 4 | Magic `MSYN` |
| 4 | 1 | Version |
| 5 | 1 | MIME length (n) |
| 6 | n | MIME type |
| 6+n | 4 | Payload length (LE) |
| 10+n | 4 | CRC-32 of payload (LE) |
| 14+n | – | Payload |

The container is padded to an even length and stored as the `data` chunk of a mono, 44.1 kHz, 16-bit WAV.

## Limits

- Lossless only. MP3, AAC or any re-encoding invalidates the file.
- Images up to 25 MB. Any image type is accepted (JPEG, PNG, GIF, WebP, BMP, ICO, TIFF, AVIF, HEIC, JXL, SVG). Formats a browser cannot preview are still converted and recovered byte for byte.
- Works from a static host or by opening `index.html` directly.

## Deploy

1. Push this folder to a repository.
2. Settings → Pages → Deploy from branch → `main` / root.

## Layout

```
index.html
css/main.css
js/app.js        interface
js/sniff.js      image type detection
js/container.js  pack / unpack
js/wav.js        WAV read / write
js/crc32.js      checksum
assets/icon.svg
```

## License

MIT © MONSTR MIND LABS
