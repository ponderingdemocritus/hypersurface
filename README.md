# Hypersurface

A looping 2D slice through 4D simplex noise, drawn as contour lines and heard as a drone.

Two of the four noise axes walk a circle, so the field, and everything driven by it, returns exactly to where it started: the animation and the sound loop with no seam. A few probe points drift through the field. Click (or press Space) and each probe becomes a voice in a scale chosen by the token's seed: the noise value at the probe sets its loudness, the local slope opens its filter, and a soft pluck sounds whenever a probe crosses a contour line. Moving the pointer slides the slice along the third axis.

It is an [ABX](https://docs.abx.io) code project. The whole program is [`hypersurface.js`](hypersurface.js): one dependency-free script (about 21 KB, a single onchain chunk), Canvas 2D and Web Audio, no libraries, no network calls.

## Seeded traits

| Trait | Values |
|---|---|
| Palette | Abyss · Ember · Aurora · Ultraviolet · Paper · Cyanotype |
| Scale | Lydian · Dorian · Minor pentatonic · Hirajoshi · Whole tone · Phrygian |
| Root | C to B, in the octave from C2 |
| Contours | 6 to 15 levels |
| Loop | 24 · 32 · 40 · 48 s |
| Probes | 3 · 4 · 5 |
| Field | Calm · Folded · Turbulent (domain-warp strength) |

## Run it locally

No build step.

```bash
python3 -m http.server 8642
# open http://localhost:8642/preview.html            (random seed)
# or   http://localhost:8642/preview.html?seed=0x…   (a specific seed)
```

`preview.html` stands in for ABX by supplying `window.abxTokenData`. Keys: click or Space for sound, R for a new seed, H to hide the panel.

With the ABX CLI (`npm install -g @artblocks/abx-cli`):

```bash
abx inspect ./hypersurface.js
abx preview --script ./hypersurface.js          # studio at http://localhost:8788
abx preview --script ./hypersurface.js --check  # repeatability across fresh browsers
```

Under an automated renderer (`navigator.webdriver`) or with `?still` in the URL, the piece holds its t = 0 frame and hides the hint, so thumbnail captures are repeatable.

## Deploy

```bash
ABX_CHAIN=base-sepolia abx deploy-code --script hypersurface.js --onchain-uri \
  --name "Hypersurface" --symbol HYPR --max 16 --mint-count 1 --embedded --dry-run
```

Drop `--dry-run` to send. `--onchain-uri` makes the token chain-complete: `tokenURI` and the `animation_url` HTML document are assembled onchain from the stored script.

## Deployments

| Network | Collection | Token 0 live view |
|---|---|---|
| **Base (8453)** | [`0xb239A7EA7c4f8FD9e148de5F3accec18C0b15847`](https://basescan.org/address/0xb239A7EA7c4f8FD9e148de5F3accec18C0b15847) | [abxcontent.app](https://t-lwiozvx7g6ibsq3u522yyadrdrhrqcj46vlshn2gxdwymr4jomqa.abxcontent.app/) · [token 1](https://t-abibiirlcoz3ge2vikivf24o2eymaqteu3qyfo6cwmtgn56qztxa.abxcontent.app/) |
| Base Sepolia (84532) | [`0x9a96F831f6b8534683F5C4C4daE81e2A179F1Df9`](https://sepolia.basescan.org/address/0x9a96F831f6b8534683F5C4C4daE81e2A179F1Df9) | [abxcontent.app](https://t-h3bzuq2qzhsbpektssnfovg2lqeb3o55qd4btffrpdsmhy2kfdrq.abxcontent.app/) |

## Credits

The 4D simplex noise is written from Stefan Gustavson's public-domain description, "Simplex noise demystified" (2005). The PRNG is sfc32 (public domain). Everything else is original. No third-party assets.

## License

[MIT](LICENSE)
