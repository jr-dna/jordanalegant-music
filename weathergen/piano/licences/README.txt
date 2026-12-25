THE WEATHER PLAYS THE PIANO (WEB PREVIEW) - THIRD-PARTY SOFTWARE NOTICES

This page's strings are played by Csound. The page includes the following open-source software,
unmodified. The full license texts are in this folder.

  Component                   Used for                    License       File
  --------------------------  --------------------------  ------------  ---------------------------
  Csound (inside csound.js)   synthesis engine (WASM)     LGPL-2.1+     LGPL-2.1.txt
    libsndfile                audio files (in the WASM)   LGPL-2.1+     libsndfile.txt
    libsamplerate             resampling (in the WASM)    BSD-2-Clause  samplerate.txt
    libFLAC                   codec (in the WASM)         BSD-3-Clause  flac.txt
    libogg                    codec (in the WASM)         BSD-3-Clause  ogg.txt
    libvorbis                 codec (in the WASM)         BSD-3-Clause  vorbis.txt
    libopus                   codec (in the WASM)         BSD-3-Clause  opus.txt
    libmpg123                 codec (in the WASM)         LGPL-2.1      mpg123.txt
    LAME                      codec (in the WASM)         LGPL-2+       lame.txt
  @csound/browser 7.0.0       loads and runs Csound       Apache-2.0    Apache-2.0.txt
    Comlink (Google Inc.)     part of @csound/browser     Apache-2.0    Apache-2.0.txt
    zlib.js (imaya)           part of @csound/browser     MIT           MIT.txt
    wasi-js constants         part of @csound/browser     MIT           MIT.txt
  Closure Library             compiled into csound.js     Apache-2.0    Apache-2.0.txt
  Instrument Serif, DM Mono   typefaces                   OFL-1.1       openfontlicense.org

Copyright notices:
  Csound: Copyright (C) the Csound developers; see https://github.com/csound/csound
  libsndfile, libsamplerate: Copyright Erik de Castro Lopo and contributors
  libFLAC, libogg, libvorbis, libopus: Copyright the Xiph.Org Foundation and contributors
  libmpg123: Copyright the mpg123 project; LAME: Copyright the LAME project
  (the license files above carry the full copyright lists)
  @csound/browser: Copyright the Csound developers
  Comlink: Copyright 2017 Google Inc.
  Closure Library: Copyright The Closure Library Authors
  zlib.js: Copyright (c) 2012 imaya
  wasi-js constants: Copyright (c) 2017 Syrus, Copyright (c) 2019 Gus Caplan
  Instrument Serif: Copyright 2022 The Instrument Serif Project Authors
  DM Mono: Copyright 2020 The DM Mono Project Authors

HOW CSOUND IS INCLUDED

csound.js is the unmodified @csound/browser 7.0.0 package
(dist/csound.js, SHA-256 c86c69291326fa3d64872f430ca9a06324a94c96db373d6bd207fdd4e5a3fc9e).
Csound and the libraries indented under it are compiled into the
WebAssembly module that csound.js carries. It is a separate file that the
page loads at run time; it can be replaced with any compatible build of
@csound/browser. csound-worklet.js is the audio worklet that csound.js
carries inside itself, copied out unchanged into a file of its own.

SOURCE CODE

Csound's source is available at https://github.com/csound/csound (tag
7.0.0) and @csound/browser's at https://www.npmjs.com/package/@csound/browser
(version 7.0.0); the other components from their project sites. For three
years from the date you obtained this software, you may also request a
complete copy of the corresponding source code of the LGPL-licensed
components, on a physical medium or by download, for no more than the cost
of providing it, by writing to support@jordanalegant.music.

OTHER THINGS ON THIS PAGE

Weather: based on data from MET Norway (api.met.no), CC BY 4.0, changed
into music. Piano samples: Versilian Community Sample Library (VCSL),
CC0, public domain.

WeatherGen's music engine, River (the piano), Prism (the ducking) and
Marionette's instruments are Copyright 2026 Jordan Alegant, all rights
reserved, and are here for use on jordanalegant.music only.
