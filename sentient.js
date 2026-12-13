/* ============================================================================
   Sentient — the chip and the visor, as things you can actually use.

   The case study tells you the chip has six capabilities and that the people
   who refused one wear a visor instead. Telling is cheap. These two sections
   let a reader install a skill, watch a civic score fall, turn the visor over
   in their hands and put it on, which is the only way a specification stops
   being a list and starts being a product.

   Neither section is written here. Both are the builds from the Sentient world
   site, dropped in as shipped:

     features-section.html -> features.css + features.js   (the six capabilities)
     visor-section.html    -> visor-base.css, visor.css,
                              visor-assets.js + visor.js   (the glasses and the OS)

   This file carries nothing but their markup, verbatim. Every id inside the two
   template strings is one those scripts bind to, so nothing in them may be
   renamed or rearranged.

   Both packages bind as their own script parses, which is the reason the
   Sentient case study opens as a real document instead of the in-page overlay:
   the overlay paints its markup long after load, and neither package would
   ever see it. case.html injects their scripts after the markup is in place.

   What was changed in the packages themselves is written at the top of
   features.css and visor-base.css: their selectors were scoped, their global
   resets dropped, and their white-on-black literals routed through variables
   so the sections follow the site's light and dark themes.

   Shape of the module
     SENTIENT_HTML()   -> both sections' markup
     initSentient(root)-> puts it in the mount caseHTML left behind
   ========================================================================== */
(function(){

/* Both sections are the shipped packages' own markup, carried across exactly
   as features-section.html and visor-section.html have them. features.js and
   visor.js bind to the ids inside, so nothing here may be renamed. The only
   edit is the removal of the features block's closing "Try it yourself"
   panel: it was a call to action pointing at the Visor, which on this page is
   the next thing you scroll to anyway. The Visor and its OS are untouched. */
var FEATURES_SECTION=`<main class="view on" id="v-features">
<section class="page-top ft-intro">
  <div class="wrap">
    <div class="sec-head"><span class="chip">FT</span><span class="lbl">Intellink · Capabilities</span></div>
    <h2>What the<br>chip can do</h2>
    <p class="lead">Six things every citizen of New Manhattan takes for granted. Each one is a gift. <b>Each one is also a door that opens both ways.</b></p>
    <div class="ft-jump" id="ftJump">
      <a href="#f-skill"><span class="chip">01</span>Skill upload</a>
      <a href="#f-tele"><span class="chip">02</span>Telepathy</a>
      <a href="#f-health"><span class="chip">03</span>Health</a>
      <a href="#f-os"><span class="chip">04</span>Search &amp; OS</a>
      <a href="#f-relive"><span class="chip">05</span>Relive</a>
      <a href="#f-enhance"><span class="chip">06</span>Enhancement</a>
    </div>
  </div>
</section>

<!-- 01 SKILL UPLOAD -->
<section class="feat" id="f-skill">
  <div class="wrap feat-grid">
    <div class="feat-copy reveal">
      <div class="sec-head"><span class="chip">01</span><span class="lbl">Skill upload</span></div>
      <h2>Learn it<br>in a minute</h2>
      <p class="lead">Practice used to take years. Now every learned skill is a package: the muscle memory, the instincts and the judgment of thousands of experts, compressed and written straight into your procedural memory.</p>
      <p class="fp">Pick a sector, choose a skill and hold still. The chip maps the package onto your own motor cortex, so your hands move like a surgeon's, a pilot's or a welder's the first time you try. Packages are licensed per sector and expire when your permit does.</p>
      <div class="spec-rows">
        <div><span>Install time</span><span>40 s – 6 min</span></div>
        <div><span>Sectors</span><span>Medical · Flight · Engineering · Language · Trade · Security</span></div>
        <div><span>Retention</span><span>Permanent while licensed</span></div>
        <div><span>Limit</span><span>3 active skills per citizen</span></div>
      </div>
      <div class="story-note"><span class="dot"></span><p><b>In the story:</b> every package is signed by Intellink. Nobody checks what else is written into it.</p></div>
    </div>
    <div class="mock reveal">
      <div class="mock-top"><span class="lbl w">Skill library</span><span class="lbl" id="skSlots">2 / 3 active</span></div>
      <div class="sectors" id="sectors">
        <button class="sec on" data-s="0">Medical</button><button class="sec" data-s="1">Flight</button><button class="sec" data-s="2">Engineering</button><button class="sec" data-s="3">Language</button><button class="sec" data-s="4">Security</button>
      </div>
      <div class="sklist" id="sklist"></div>
      <div class="install" id="install">
        <div class="ins-top"><span class="lbl w" id="insName">Select a skill to upload</span><span class="lbl" id="insPct"></span></div>
        <div class="pbar"><i id="insBar"></i></div>
        <div class="lbl ins-step" id="insStep">Hold still during upload</div>
      </div>
    </div>
  </div>
</section>

<!-- 02 TELEPATHY -->
<section class="feat alt" id="f-tele">
  <div class="wrap feat-grid">
    <div class="feat-copy reveal">
      <div class="sec-head"><span class="chip">02</span><span class="lbl">Telepathic communication</span></div>
      <h2>Say it<br>without speaking</h2>
      <p class="lead">Messages arrive as thoughts and leave the same way. No typing, no talking. Shape the words in your head, hold the thought for half a second, and they're delivered.</p>
      <p class="fp">The chip separates intent from noise: what you mean to send from what just crosses your mind. Direct links let two people share a live channel of words, images and even mood. Group channels carry a whole team's voice at once, and in an emergency the overlay can push one message to every mind in a district.</p>
      <div class="spec-rows">
        <div><span>Latency</span><span>~12 ms in the city</span></div>
        <div><span>Channels</span><span>Direct · Group · Broadcast</span></div>
        <div><span>Payload</span><span>Words · Images · Emotion tags</span></div>
        <div><span>Send gesture</span><span>Hold the thought 0.4 s</span></div>
      </div>
      <div class="story-note"><span class="dot"></span><p><b>In the story:</b> the network decides what counts as intent. It keeps everything else too.</p></div>
    </div>
    <div class="mock reveal">
      <div class="mock-top"><span class="lbl w"><span class="dot"></span>&nbsp; Direct link · Jonas</span><span class="lbl">Live</span></div>
      <div class="thread" id="thread">
        <div class="tm in"><span class="lbl">Jonas · thought</span><p>Are you still in the tower?</p></div>
        <div class="tm out"><span class="lbl">You · thought</span><p>Sublevel nine. Something's wrong with the core</p></div>
        <div class="tm in"><span class="lbl">Jonas · image</span><div class="tm-img"></div></div>
      </div>
      <div class="compose">
        <div class="wave" id="wave"></div>
        <div class="comp-row"><span class="lbl w" id="compTxt">Thinking…</span><button class="pill sm" id="sendThought">Hold to send</button></div>
      </div>
    </div>
  </div>
</section>

<!-- 03 HEALTH -->
<section class="feat" id="f-health">
  <div class="wrap feat-grid">
    <div class="feat-copy reveal">
      <div class="sec-head"><span class="chip">03</span><span class="lbl">Health monitoring</span></div>
      <h2>A doctor<br>that never sleeps</h2>
      <p class="lead">The chip reads your body through your nervous system: heart rhythm, blood chemistry, hormones, sleep and stress. It notices you're getting sick days before you do.</p>
      <p class="fp">Every reading is checked against your own baseline and the city's. Small problems get fixed quietly by tuning the signals the brain already sends: better sleep, steadier glucose, less pain. Big problems call a medic to your exact location before you've hit the ground.</p>
      <div class="spec-rows">
        <div><span>Sampling</span><span>Continuous · 1,000 Hz</span></div>
        <div><span>Tracks</span><span>Cardio · Neuro · Metabolic · Sleep · Stress</span></div>
        <div><span>Early warning</span><span>Up to 9 days ahead of symptoms</span></div>
        <div><span>Emergency</span><span>Auto-dispatch with location</span></div>
      </div>
      <div class="story-note"><span class="dot"></span><p><b>In the story:</b> your civic score drops when your stress rises. Calm citizens are good citizens.</p></div>
    </div>
    <div class="mock reveal">
      <div class="mock-top"><span class="lbl w">Vitals · Live</span><span class="lbl">Baseline · Nominal</span></div>
      <div class="vit-big"><div><div class="lbl">Heart rate</div><div class="px"><span id="hHr">64</span><small>BPM</small></div></div><div class="ecg"><canvas id="ecg"></canvas></div></div>
      <div class="vgrid">
        <div class="vc"><div class="lbl">SpO₂</div><div class="px">98<small>%</small></div><div class="mini"><i style="width:98%"></i></div></div>
        <div class="vc"><div class="lbl">Glucose</div><div class="px">5.4<small>mmol</small></div><div class="mini"><i style="width:62%"></i></div></div>
        <div class="vc"><div class="lbl">Cortisol</div><div class="px" id="hCort">Low</div><div class="mini"><i id="hCortBar" style="width:28%"></i></div></div>
        <div class="vc"><div class="lbl">Sleep</div><div class="px">88<small>/100</small></div><div class="mini"><i style="width:88%"></i></div></div>
      </div>
      <div class="alertrow" id="hAlert"><span class="dot"></span><span>Early marker · Viral load rising · Rest advised</span></div>
    </div>
  </div>
</section>

<!-- 04 SEARCH + OS -->
<section class="feat alt" id="f-os">
  <div class="wrap feat-grid">
    <div class="feat-copy reveal">
      <div class="sec-head"><span class="chip">04</span><span class="lbl">Built-in search &amp; OS</span></div>
      <h2>The internet<br>is in your head</h2>
      <p class="lead">Wonder about something and the answer is already there. Search runs on your intent, not your words, and its results sit quietly at the edge of your vision.</p>
      <p class="fp">The Neural Overlay OS runs everything else: apps, files, payments, maps and the overlay you see the city through. Look at a building and you get its history. Look at a menu and it's translated. Think "open" and the control center unfolds. There's no device to carry and nothing to charge.</p>
      <div class="spec-rows">
        <div><span>Query</span><span>Intent-based · No typing</span></div>
        <div><span>Display</span><span>Ambient · Anchored · Full view</span></div>
        <div><span>Storage</span><span>Personal cloud · Memory-linked</span></div>
        <div><span>Power</span><span>Body heat and glucose</span></div>
      </div>
      <div class="story-note"><span class="dot"></span><p><b>In the story:</b> results are ranked by relevance and by policy. Some questions return nothing at all.</p></div>
    </div>
    <div class="mock reveal">
      <div class="mock-top"><span class="lbl w">Neural search</span><span class="lbl">Intent detected</span></div>
      <div class="q"><span class="dot w"></span><span id="qText"></span><span class="caret"></span></div>
      <div class="results" id="results"></div>
      <div class="apps">
        <div class="app on"><span class="lbl">Mode</span><span class="px">Focus</span></div>
        <div class="app"><span class="lbl">Pay</span><span class="px">Wallet</span></div>
        <div class="app"><span class="lbl">Nav</span><span class="px">Route</span></div>
        <div class="app"><span class="lbl">Lang</span><span class="px">Translate</span></div>
      </div>
    </div>
  </div>
</section>

<!-- 05 RELIVE -->
<section class="feat" id="f-relive">
  <div class="wrap feat-grid">
    <div class="feat-copy reveal">
      <div class="sec-head"><span class="chip">05</span><span class="lbl">Relive &amp; custom trips</span></div>
      <h2>Live it<br>again</h2>
      <p class="lead">Every moment you've lived since the chip was fitted is recorded: sight, sound, touch and feeling. Pick one and step back inside it as if it were happening now.</p>
      <p class="fp">Relive a birthday, a first kiss, or the last conversation with someone you lost. Or load a custom trip: a full-sensory experience someone else recorded or built from nothing. Climb a mountain you've never seen. Feel what a stranger felt. Turn each sense up or down. Trips can be shared, sold and edited, and that's where it gets complicated.</p>
      <div class="spec-rows">
        <div><span>Channels</span><span>Sight · Sound · Touch · Smell · Emotion</span></div>
        <div><span>Modes</span><span>Relive · Shared · Custom trip</span></div>
        <div><span>Archive</span><span>Since implant · Lossless</span></div>
        <div><span>Safety</span><span>Auto-exit on distress</span></div>
      </div>
      <div class="story-note"><span class="dot"></span><p><b>In the story:</b> a memory can be edited. Once you've relived it, you can't tell which version was real.</p></div>
    </div>
    <div class="mock reveal">
      <div class="mock-top"><div class="seg" id="rlMode"><button class="on" data-m="0">Relive</button><button data-m="1">Custom trip</button></div><span class="lbl" id="rlRec">● Rec 2097</span></div>
      <div class="screen" id="rlScreen"><div class="scr-bg" id="rlBg"></div><div class="scr-cap"><div class="px" id="rlTitle">Lisbon</div><div class="lbl w" id="rlSub">Aug 14 2097 · 19:42 · With Maya</div></div></div>
      <div class="scrub"><div class="track" id="rlTrack"><i id="rlHead"></i></div><div class="lbl tl-labels"><span>00:00</span><span id="rlTime">00:00</span><span id="rlDur">04:12</span></div></div>
      <div class="chans" id="chans">
        <label><span class="lbl">Sight</span><input type="range" min="0" max="100" value="100"></label>
        <label><span class="lbl">Sound</span><input type="range" min="0" max="100" value="80"></label>
        <label><span class="lbl">Touch</span><input type="range" min="0" max="100" value="60"></label>
        <label><span class="lbl">Emotion</span><input type="range" min="0" max="100" value="90"></label>
      </div>
    </div>
  </div>
</section>

<!-- 06 ENHANCEMENT -->
<section class="feat alt" id="f-enhance">
  <div class="wrap feat-grid">
    <div class="feat-copy reveal">
      <div class="sec-head"><span class="chip">06</span><span class="lbl">Enhanced mental &amp; physical ability</span></div>
      <h2>More than<br>human</h2>
      <p class="lead">The chip doesn't just read your nervous system. It tunes it. Signals move faster, focus holds longer and your muscles fire with a precision the body was never built for.</p>
      <p class="fp">Mentally: near-perfect recall, faster processing and focus on demand. Physically: shorter reaction times, synchronized muscle firing for more strength, and pain you can turn down to keep going. Civilian chips are capped by law. Military, security and Intellink chips aren't.</p>
      <div class="spec-rows">
        <div><span>Civilian cap</span><span>Tier 2</span></div>
        <div><span>Recall</span><span>Indexed · Instant</span></div>
        <div><span>Pain</span><span>User-adjustable</span></div>
        <div><span>Side effects</span><span>Classified</span></div>
      </div>
      <div class="story-note"><span class="dot"></span><p><b>In the story:</b> a chip fused with an AGI has no cap at all.</p></div>
    </div>
    <div class="mock reveal">
      <div class="mock-top"><span class="lbl w">Performance profile</span><div class="seg" id="enTier"><button data-t="0">Baseline</button><button class="on" data-t="1">Tier 2</button><button data-t="2" class="red">Unbound</button></div></div>
      <div class="bars" id="enBars"></div>
      <div class="lbl en-foot" id="enFoot">Civilian limit · Licensed</div>
    </div>
  </div>
</section>

</main>`;

/* The visor section is the shipped package's own markup, pasted in exactly
   as visor-section.html has it. visor.js binds to these ids, so nothing
   here may be renamed or rearranged. */
var VISOR_SECTION=`<main class="visor-root" id="v-overlay">
<section class="vz" id="vz">
  <canvas id="vzGL"></canvas>
  <div class="vz-grid grid-bg"></div>
  <div class="vz-intro" id="vzIntro">
    <div class="sec-head"><span class="chip">01</span><span class="lbl">Intellink Visor</span></div>
    <h2 class="vz-h">The overlay,<br>without the chip</h2>
    <p>Not everyone let Intellink inside their head. Visor puts the same city on a strip of glass: a wraparound lens, a camera, and two ear clasps that hold it all in place.</p>
    <div class="vz-hint"><span class="vz-drag"></span>Drag to turn it · tap a part to open it</div>
  </div>
  <div class="vz-hots" id="vzHots"></div>
  <div class="vz-list" id="vzList"></div>
  <aside class="vz-panel glass" id="vzPanel" aria-live="polite">
    <button class="vz-x" id="vzX" aria-label="Close">×</button>
    <div class="sec-head"><span class="chip" id="vpN">02</span><span class="lbl" id="vpK">Screen</span></div>
    <h3 class="vz-ph" id="vpH">Light on the glass</h3>
    <p id="vpP"></p>
    <div class="vz-specs" id="vpS"></div>
    <div class="vz-pnav"><button id="vpPrev">← Prev</button><button id="vpNext">Next →</button></div>
  </aside>
  <button class="vz-reset" id="vzReset">Reset view</button>
</section>

<section id="vos">
  <div class="wrap">
    <div class="vos-head reveal">
      <div>
        <div class="sec-head"><span class="chip">02</span><span class="lbl">Visor OS</span></div>
        <h2>Try them on</h2>
        <p class="lead">This is what Visor users see. Chip users get the whole field of vision; Visor users get <b>glass panels floating in the centre of the lens</b>, and they talk and tap instead of thinking. Open apps, reply to Jonas, take a photo, change the tint.</p>
      </div>
      <button class="vos-on" id="vxOn"><span class="dot w"></span> Put on Visor</button>
    </div>
  </div>
  <div class="vx-wrap">
    <div class="vx" id="vx">
      <canvas class="vx-world" id="vxWorld"></canvas>
      <div class="vx-tint" id="vxTint"></div>
      <div class="vx-ar" id="vxAR"></div>
      <div class="vx-ui" id="vxUI">
        <div class="vx-status">
          <div class="vx-st-l"><span class="vx-logo">VISOR</span><span class="vx-ser">IL-2 · KAI R.</span></div>
          <div class="vx-st-r">
            <span class="vx-rec" id="vxRec" title="Camera light"><i></i>CAM</span>
            <span class="vx-ico" title="Link">LINK <b>●●●○</b></span>
            <span class="vx-ico" id="vxBatt">82%</span>
            <button class="vx-ccb" id="vxCCb" aria-label="Control centre"><svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg></button>
          </div>
        </div>

        <!-- Hansen's rule for the Iron Man HUD was that every widget had a
             reason he could write down. These are the instruments that are
             always on, because a visor that cannot tell you its link, its
             charge, what its optics are doing and which way you are facing is
             not reporting anything. The heading tape is the compass. -->
        <div class="vx-inst" aria-hidden="true">
          <div class="vx-instr"><span>OPTICS</span><b id="vxOpticR">STANDARD</b></div>
          <div class="vx-instr"><span>LINK</span><b>6G · −11 dBm</b></div>
          <div class="vx-instr"><span>CELL</span><b id="vxCell">82%</b></div>
          <div class="vx-instr"><span>AMBIENT</span><b id="vxLux">14 lx</b></div>
          <div class="vx-instr"><span>AUDIO</span><b>BONE · 60%</b></div>
          <div class="vx-att"><i id="vxAttI"></i></div>
        </div>
        <div class="vx-tape" aria-hidden="true"><div class="vx-tape-r" id="vxTape"></div><u></u></div>

        <!-- World-locked rather than head-locked: these sit on things in the
             street, which the AR literature prefers and which is the whole
             difference between an overlay and a dashboard. -->
        <div class="vx-tags" id="vxTags" aria-hidden="true">
          <button class="vx-tag" style="left:62%;top:37%" data-tag="rider"><i></i><em><b>Courier · unlinked</b><span>No chip signature</span></em></button>
          <button class="vx-tag r" style="left:74.5%;top:19%" data-tag="sign"><i></i><em><b>Sector 4 · Halcyon</b><span>Translating · zh</span></em></button>
          <button class="vx-tag r" style="left:44%;top:29%" data-tag="stall"><i></i><em><b>Noodle stall</b><span>Open · 4 min walk</span></em></button>
        </div>
        <div class="vx-ret" aria-hidden="true"><i></i><i></i><i></i><i></i><u></u></div>
        <!-- Pushed out of the middle on purpose. The centre of the field is
             where the street is, and every AR guideline says to leave it
             alone; it is also where the rider is in this particular frame. -->
        <div class="vx-home" id="vxHome">
          <div class="vx-clock" id="vxClock">09:41</div><span class="vx-time" id="vxTime" hidden>09:41</span>
          <div class="vx-date" id="vxDate">Tue 24 Nov</div>
          <div class="vx-greet" id="vxGreet">Good morning, Kai</div>
          <div class="vx-widgets">
            <div class="vx-wg glass" data-open="weather"><span class="lbl">New Manhattan</span><b>14°</b><span>Rain at 10:20</span></div>
            <div class="vx-wg glass" data-open="calendar"><span class="lbl">Next</span><b>Coffee · Jonas</b><span>08:30 · Orbit, Halcyon St</span></div>
            <div class="vx-wg glass" data-open="health"><span class="lbl">Today</span><b>4,218 steps</b><span>HR 72 · from the clasps</span></div>
          </div>
        </div>
        <div class="vx-wins" id="vxWins"></div>
        <div class="vx-toasts" id="vxToasts"></div>
        <div class="vx-cc glass" id="vxCC">
          <div class="lbl" style="margin-top:0">Systems</div>
          <div class="vx-cc-g">
            <button class="vx-tg on" data-t="link"><b>Link</b><span>Connected</span></button>
            <button class="vx-tg" data-t="focus"><b>Focus</b><span>Off</span></button>
            <button class="vx-tg on" data-t="cam"><b>Camera</b><span>Allowed</span></button>
            <button class="vx-tg" data-t="ads"><b>Ad filter</b><span>Off</span></button>
          </div>
          <label class="vx-sl"><span>Lens tint</span><input type="range" id="vxTintR" min="0" max="80" value="18"><em id="vxTintV">18%</em></label>
          <label class="vx-sl"><span>Display</span><input type="range" id="vxBriR" min="40" max="100" value="92"><em id="vxBriV">92%</em></label>
          <label class="vx-sl"><span>Volume</span><input type="range" id="vxVolR" min="0" max="100" value="60"><em id="vxVolV">60%</em></label>
          <div class="lbl">Optics</div>
          <div class="vx-envs" id="vxEnvs"></div>
        </div>
        <div class="vx-assist glass" id="vxAssist"></div>
        <form class="vx-voice glass" id="vxVoice" autocomplete="off">
          <button type="button" class="vx-mic" id="vxMic" aria-label="Voice"><i></i><i></i><i></i></button>
          <input id="vxQ" placeholder='Say "Hey Visor" — try "navigate to Halcyon" or "take a photo"'>
        </form>
        <div class="vx-dock glass" id="vxDock"></div>
      </div>
      <div class="vx-cam" id="vxCam"><i></i><i></i><i></i><i></i><div class="vx-cam-b"><button class="vx-mode" id="vxMode">Photo</button><button class="vx-shut" id="vxShut" aria-label="Capture"></button><div class="vx-roll" id="vxRoll"></div></div><div class="vx-flash" id="vxFlash"></div><div class="vx-rtime" id="vxRT"></div></div>
      <div class="vx-lens"></div>
      <div class="vx-boot" id="vxBoot"><div class="vx-boot-in"><div class="vx-boot-logo">VISOR</div><div class="vx-boot-s" id="vxBootS">Fitting clasps…</div><div class="vx-boot-bar"><i id="vxBootB"></i></div></div></div>
      <button class="vx-exit" id="vxExit">✕ Take off</button>
    </div>
  </div>
  <div class="wrap">
    <div class="vos-cmp reveal">
      <div class="vos-row vos-hd"><span></span><span class="lbl w">Visor</span><span class="lbl">Chip</span></div>
      <div class="vos-row"><span class="lbl">Display</span><span>Glass panels in the lens</span><span>Whole field of view</span></div>
      <div class="vos-row"><span class="lbl">Input</span><span>Voice, clasp taps, gaze</span><span>Thought</span></div>
      <div class="vos-row"><span class="lbl">Audio</span><span>Bone conduction</span><span>Direct to nerve</span></div>
      <div class="vos-row"><span class="lbl">Take it off</span><span>Any time</span><span>Surgery</span></div>
    </div>
  </div>
</section>
</main>`;

window.SENTIENT_HTML=function(){return FEATURES_SECTION+VISOR_SECTION;};

/* ==========================================================================
   BEHAVIOUR
   ======================================================================== */
/* Both packages bind to their markup as their own scripts parse, so all this
   has to do is put the markup in the document first. It is deliberately not
   idempotent in the way the old version was: there is nothing here to tear
   down, and the one case study that uses it opens as a whole document. */
window.initSentient=function(root){
  if(!root)return;
  var mount=root.querySelector('[data-sen-mount]');
  if(!mount||mount.getAttribute('data-ready')==='1')return;
  mount.innerHTML=window.SENTIENT_HTML();
  mount.setAttribute('data-ready','1');
};

})();
