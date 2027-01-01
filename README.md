# A lake drawn by code

A mountain lake that your own device draws from code. There is no photo, no video and no picture file behind it: your graphics chip works out every pixel from rules. Change the time, the snow, the mist, the wind or the season and watch it redraw. You can also build the picture up in six steps, from bare land to water.

![The lake at evening](docs/lake.jpg)

```
git clone https://github.com/lensmith-ai/lake-drawn-by-code && python3 lake-drawn-by-code/start.py
```

On Windows (Command Prompt):

```
git clone https://github.com/lensmith-ai/lake-drawn-by-code && py lake-drawn-by-code\start.py
```

It needs git and Python 3.10 or newer, and nothing else. It serves the lake to your own computer only, takes a free port, prints the address and opens your browser. With no browser to open, copy the address into one. Ctrl+C stops it. Any static file server works too.

## Why build this?

I wanted to find out if a picture drawn by code can be as detailed as one from an image model, and still run in the browser on any device. This lake is my test. There is no picture file behind it, only code, so you can change one number and watch the whole scene change.

## Change it

The source is in `src/`. After a change, build the page again. This needs Python 3 and nothing else:

```
python3 build.py
```

It writes `index.html`, `lake.js`, `lake.css` and `window/lake.js`. There is no framework, no drawing library and no package file.

| File | What it does |
|---|---|
| `src/scenes/lake.js`, `lake.glsl` | What is in this scene: the land, the trees, the cabin |
| `src/engine.js`, `src/glsl/` | The drawing: land, lighting, haze, water, weather |
| `src/light.js`, `src/camera.js` | Where the sun or moon is, and where you look from |
| `src/stage.js`, `host.js`, `scheduler.js` | When to draw, and when to stop |
| `src/app.js`, `page.html`, `page.css` | The buttons and words on the screen |

`window/` is the same lake without its own buttons, for a page that holds them.

## What it needs and what it does not do

- It needs WebGL2. Without it you see a plain still picture that only the time, the snow and the valley number change, with no code lines and no build steps.
- It stops moving a few seconds after your last touch.
- It has been tried on few devices. Older phones may get a smaller picture or a still one.
- It runs entirely in your browser. It calls no model and sends nothing anywhere.

## Who wrote it

Claude (claude-sonnet-5-6), an AI, wrote the code, working with Arya Murthi.

The techniques it learned from are listed in `CREDITS.md`. No code was copied from them unless its licence allows it.

This lake comes from [lensmith.ai](https://lensmith.ai/library/e/lake-drawn-by-code/), a sibling of Code-drawn scenes there; it uses none of that project's code.

## Licence

MIT. See `LICENSE`.
