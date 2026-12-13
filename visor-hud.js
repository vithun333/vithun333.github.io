/* ============================================================================
   Visor OS — the instruments added in the HUD redesign.

   visor.js is the package and is left alone. This drives only the parts that
   were not in it: the heading tape, the attitude ball, the ambient and cell
   readouts, and the tags that sit on things in the street.

   Everything here obeys the same rule the rest of the site does about idle
   work: one timer, running only while the visor is on screen, stopped the
   moment it is not. A HUD that keeps animating inside a closed tab is the
   kind of thing this portfolio is supposed to be arguing against.
   ========================================================================== */
(function(){
  var vx=document.getElementById('vx');
  if(!vx)return;

  var reduced=false;
  try{reduced=!!window.MOTION_REDUCED;}catch(e){}

  /* ------------------------------------------------------ heading tape */
  /* A compass drawn as a strip of bearings that slides under a fixed marker,
     which is how every aircraft HUD has done it since they were glass. */
  var tape=document.getElementById('vxTape'),CARD={0:'N',45:'NE',90:'E',135:'SE',
    180:'S',225:'SW',270:'W',315:'NW'};
  if(tape){
    var html='';
    /* three full turns of bearings so the strip can scroll a long way before
       it has to be wrapped back to the middle */
    for(var t=-360;t<=720;t+=15){
      var b=((t%360)+360)%360;
      html+='<span class="'+(b%45===0?'maj':'')+'">'+(CARD[b]||b)+'</span>';
    }
    tape.innerHTML=html;
  }

  /* -------------------------------------------------------- the readouts */
  var attI=document.getElementById('vxAttI'),
      lux=document.getElementById('vxLux'),
      cell=document.getElementById('vxCell'),
      batt=document.getElementById('vxBatt');

  /* The wearer is walking, so the numbers drift rather than sitting still.
     They are driven off one clock rather than off random(), so the tape, the
     horizon and the light reading stay in step with each other. */
  var t0=performance.now();
  function frame(now){
    if(!vx.isConnected)return stop();
    var T=(now-t0)/1000;
    if(tape)tape.style.transform='translateX('+(-((T*7)%510)-120).toFixed(1)+'px)';
    if(attI)attI.style.transform='rotate('+(Math.sin(T*.55)*4.5).toFixed(2)+'deg)';
    if(lux)lux.textContent=(12+Math.round(Math.sin(T*.31)*6+Math.sin(T*1.7)*2))+' lx';
    /* the cell readout mirrors the package's own battery so the rail and the
       status bar can never disagree with each other */
    if(cell&&batt)cell.textContent=batt.textContent;
    raf=requestAnimationFrame(frame);
  }
  var raf=null;
  function start(){if(!raf&&!reduced)raf=requestAnimationFrame(frame);if(reduced)frame(performance.now());}
  function stop(){if(raf)cancelAnimationFrame(raf);raf=null;}

  if(typeof IntersectionObserver!=='undefined'){
    new IntersectionObserver(function(es){
      es.forEach(function(e){e.isIntersecting||vx.classList.contains('full')?start():stop();});
    },{threshold:.02}).observe(vx);
  }else start();
  document.addEventListener('visibilitychange',function(){document.hidden?stop():start();});

  /* ------------------------------------------------------- street tags */
  /* They open one at a time, on a slow cycle, the way a scanner would work
     through what it can see rather than labelling the whole street at once.
     Hovering or focusing one takes it over; the cycle resumes after. */
  var tags=[].slice.call(vx.querySelectorAll('.vx-tag'));
  if(tags.length){
    var i=-1,held=false;
    function cycle(){
      if(held)return;
      tags.forEach(function(t){t.classList.remove('on');});
      i=(i+1)%tags.length;
      tags[i].classList.add('on');
    }
    tags.forEach(function(t){
      t.addEventListener('pointerenter',function(){held=true;});
      t.addEventListener('pointerleave',function(){held=false;});
      t.addEventListener('focus',function(){held=true;});
      t.addEventListener('blur',function(){held=false;});
      /* Tapping one asks the assistant about it, so a tag is a control and
         not a sticker. It goes through the visor's own voice field rather
         than reaching into the package's internals, which means it behaves
         exactly as if you had said it out loud. */
      t.addEventListener('click',function(){
        var q=t.querySelector('b'),f=document.getElementById('vxQ'),
            form=document.getElementById('vxVoice');
        if(!q||!f||!form)return;
        f.value=q.textContent;
        if(typeof form.requestSubmit==='function')form.requestSubmit();
        else form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
      });
    });
    cycle();
    var cyT=setInterval(function(){
      if(!vx.isConnected){clearInterval(cyT);return;}
      if(!document.hidden)cycle();
    },5200);
  }
})();
