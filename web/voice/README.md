# Your own DJ voice (optional)

AUXBOT can play short recorded shout-outs ("Make some noise!", "Next one!") over the music, with the music dipping under them. No clips ship with the project, so by default the "My voice" option is hidden.

To turn it on:

1. Record or generate your own short clips (MP3, 0.5 to 5 seconds each). Only use a voice you have the right to use.
2. Put them in this folder.
3. Copy `pack.example.json` to `pack.json` and list your files.

The four groups are:

- `open`: played when the party starts
- `close`: played when you end the party
- `next`: played about every third song
- `hype`: played when you press the Hype button

`pack.json` and `*.mp3` files in this folder are ignored by git, so your voice stays on your machine.
