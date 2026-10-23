export const ARA_CSS = `
.ar{display:inline-block;line-height:0;position:relative;flex-shrink:0}
.ar-svg{overflow:visible;display:block}

/* base : respiration, petits coups de tête de perroquet */
.ar-bob{transform-origin:62px 120px;animation:ar-breath 2.6s ease-in-out infinite}
@keyframes ar-breath{0%,100%{transform:scale(1,1)}50%{transform:scale(1.015,1.03)}}
.ar-rig{transform-origin:62px 84px;transition:transform .25s cubic-bezier(.23,1,.32,1)}
.ar-head{transform-origin:56px 56px;animation:ar-cock 5.5s cubic-bezier(.23,1,.32,1) infinite;transition:transform .2s cubic-bezier(.23,1,.32,1)}
@keyframes ar-cock{0%,58%{transform:rotate(0)}62%,74%{transform:rotate(-11deg)}78%,100%{transform:rotate(0)}}
.ar-crest{transform-origin:60px 16px;animation:ar-crest 3s ease-in-out infinite;transition:transform .2s cubic-bezier(.23,1,.32,1)}
@keyframes ar-crest{0%,100%{transform:rotate(0)}50%{transform:rotate(-7deg)}}
.ar-tail{transform-origin:68px 96px;animation:ar-tail 3.4s ease-in-out infinite;transition:transform .25s cubic-bezier(.23,1,.32,1)}
@keyframes ar-tail{0%,100%{transform:rotate(0)}50%{transform:rotate(4deg)}}
.ar-eye{transform-box:fill-box;transform-origin:center;animation:ar-blink 4.2s infinite}
@keyframes ar-blink{0%,93%,100%{transform:scaleY(1)}96%{transform:scaleY(.1)}}
.ar-pupil{transform:translate(calc(var(--px,0)*1px),calc(var(--py,0)*1px));transition:transform .12s ease-out}
.ar-lookp{transition:transform .2s cubic-bezier(.23,1,.32,1)}
.ar-jaw{transform-origin:33px 45px;transition:transform .15s cubic-bezier(.23,1,.32,1)}
.ar-wopen,.ar-wfar{opacity:0;transform-origin:64px 60px}
.ar-wfar{transform:translate(6px,-2px) scale(.92)}
.ar-feet{transform-origin:62px 112px;transition:transform .2s cubic-bezier(.23,1,.32,1)}
.ar-foot{transform-box:fill-box;transform-origin:50% 0}

/* vol */
.ar-fly .ar-wopen,.ar-fly .ar-wfar,.ar-hover .ar-wopen,.ar-hover .ar-wfar,.ar-happy .ar-wopen,.ar-happy .ar-wfar,.ar-wave .ar-wopen{opacity:1}
.ar-fly .ar-wfold,.ar-hover .ar-wfold,.ar-happy .ar-wfold,.ar-wave .ar-wfold{opacity:0}
.ar-fly .ar-wopen{animation:ar-flap .3s ease-in-out infinite}
.ar-fly .ar-wfar{animation:ar-flapf .3s ease-in-out infinite;animation-delay:-.03s}
@keyframes ar-flap{0%,100%{transform:rotate(-18deg)}50%{transform:rotate(78deg)}}
@keyframes ar-flapf{0%,100%{transform:translate(6px,-2px) rotate(-26deg) scale(.92)}50%{transform:translate(6px,-2px) rotate(64deg) scale(.92)}}
.ar-fly .ar-rig{transform:rotate(-16deg)}
.ar-fly .ar-head{animation:none;transform:rotate(9deg)}
.ar-fly .ar-feet,.ar-hover .ar-feet{transform:translate(4px,-5px) scale(.8)}
.ar-fly .ar-tail{animation:none;transform:rotate(-10deg)}
.ar-fly .ar-bob{animation:ar-flybob .3s ease-in-out infinite}
@keyframes ar-flybob{0%,100%{transform:translateY(1.5px)}50%{transform:translateY(-2.5px)}}
.ar-hover .ar-rig{transform:rotate(-4deg)}
.ar-hover .ar-wopen{animation:ar-flap .22s ease-in-out infinite}
.ar-hover .ar-wfar{animation:ar-flapf .22s ease-in-out infinite;animation-delay:-.02s}
.ar-hover .ar-bob{animation:ar-flybob .44s ease-in-out infinite}
.ar-hover .ar-tail{animation:ar-tailf .44s ease-in-out infinite}
@keyframes ar-tailf{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(5deg)}}

/* salut de l'aile */
.ar-wave .ar-wopen{animation:ar-wave .5s ease-in-out infinite}
@keyframes ar-wave{0%,100%{transform:rotate(-50deg)}50%{transform:rotate(-14deg)}}
.ar-wave .ar-jaw{transform:rotate(-16deg)}
.ar-wave .ar-head{animation:none;transform:rotate(-6deg)}

/* sautille */
.ar-hop .ar-bob{animation:ar-hop .28s cubic-bezier(.3,.7,.4,1) infinite}
@keyframes ar-hop{0%,100%{transform:translateY(0) scale(1.08,.9)}45%{transform:translateY(-5px) scale(.95,1.06)}}

/* danse */
.ar-dance .ar-bob{animation:ar-dbob .42s ease-in-out infinite}
@keyframes ar-dbob{0%,100%{transform:translateY(0) scale(1.04,.95)}50%{transform:translateY(-5px) scale(.98,1.03)}}
.ar-dance .ar-rig{animation:ar-sway .84s ease-in-out infinite}
@keyframes ar-sway{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(7deg)}}
.ar-dance .ar-head{animation:ar-dhead .42s ease-in-out infinite}
@keyframes ar-dhead{0%,100%{transform:translate(0,0) rotate(0)}50%{transform:translate(-4px,3px) rotate(-12deg)}}
.ar-dance .ar-crest{animation:ar-crest .42s ease-in-out infinite}
.ar-dance .ar-fl{animation:ar-step .84s ease-in-out infinite}
.ar-dance .ar-fr{animation:ar-step .84s ease-in-out infinite;animation-delay:-.42s}
@keyframes ar-step{0%,45%,100%{transform:translateY(0)}22%{transform:translateY(-5px)}}
.ar-dance .ar-tail{animation:ar-tailf .42s ease-in-out infinite}
.ar-dance .ar-jaw{transform:rotate(-14deg)}

/* parle */
.ar-talk .ar-jaw{animation:ar-jaw .32s ease-in-out infinite}
@keyframes ar-jaw{0%,100%{transform:rotate(0)}50%{transform:rotate(-24deg)}}
.ar-talk .ar-head{animation:ar-nod .32s ease-in-out infinite}
@keyframes ar-nod{0%,100%{transform:rotate(0)}50%{transform:rotate(-4deg)}}

/* réfléchit */
.ar-think .ar-head{animation:none;transform:rotate(12deg)}
.ar-think .ar-lookp{transform:translate(1px,-2.4px)}
.ar-dot{animation:ar-dot 1.2s ease-in-out infinite}
@keyframes ar-dot{0%,100%{opacity:.25;transform:translateY(0)}50%{opacity:1;transform:translateY(-3px)}}

/* content */
.ar-happy .ar-wopen{animation:ar-flut .16s ease-in-out infinite}
.ar-happy .ar-wfar{animation:ar-flutf .16s ease-in-out infinite}
@keyframes ar-flut{0%,100%{transform:rotate(-32deg)}50%{transform:rotate(-2deg)}}
@keyframes ar-flutf{0%,100%{transform:translate(6px,-2px) rotate(-40deg) scale(.92)}50%{transform:translate(6px,-2px) rotate(-10deg) scale(.92)}}
.ar-happy .ar-bob,.ar-alert .ar-bob{animation:ar-jumpy .6s ease-in-out infinite}
@keyframes ar-jumpy{0%,100%{transform:translateY(0) scale(1.06,.92)}40%{transform:translateY(-16px) scale(.96,1.05)}70%{transform:translateY(0) scale(1.06,.92)}}
.ar-happy .ar-jaw{transform:rotate(-20deg)}
.ar-happy .ar-crest{animation:none;transform:rotate(-10deg) scale(1.2)}
.ar-spark{transform-box:fill-box;transform-origin:center;animation:ar-spark 1s ease-in-out infinite}
@keyframes ar-spark{0%,100%{transform:scale(.3) rotate(0);opacity:0}50%{transform:scale(1) rotate(45deg);opacity:1}}

/* alerte */
.ar-alert .ar-crest{animation:none;transform:rotate(-14deg) scale(1.35)}
.ar-alert .ar-jaw{transform:rotate(-18deg)}
.ar-excl{transform-box:fill-box;transform-origin:center;animation:ar-excl .6s ease-in-out infinite}
@keyframes ar-excl{0%,100%{transform:scale(1)}50%{transform:scale(1.2)}}

/* oups */
.ar-error .ar-svg{animation:ar-shake .36s ease-in-out 3}
@keyframes ar-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-2.5px)}75%{transform:translateX(2.5px)}}
.ar-error .ar-crest{animation:none;transform:rotate(30deg)}
.ar-error .ar-head{animation:none;transform:rotate(-8deg)}
.ar-drop{animation:ar-drop 1.4s ease-in-out infinite}
@keyframes ar-drop{0%{opacity:0;transform:translateY(-3px)}40%{opacity:1}100%{opacity:0;transform:translateY(7px)}}

/* dort */
.ar-sleep .ar-bob{animation:ar-sleepb 4s ease-in-out infinite}
@keyframes ar-sleepb{0%,100%{transform:scale(1,1)}50%{transform:scale(1.03,1.06)}}
.ar-sleep .ar-rig{transform:translateY(3px) scale(1.07,.95)}
.ar-sleep .ar-head{animation:none;transform:translate(7px,7px) rotate(-16deg)}
.ar-sleep .ar-crest{animation:none;transform:rotate(22deg)}
.ar-sleep .ar-tail{animation:none;transform:rotate(6deg)}
.ar-z{opacity:0;animation:ar-z 3s ease-in-out infinite}
@keyframes ar-z{0%{opacity:0;transform:translate(0,0) scale(.6)}30%{opacity:1}100%{opacity:0;transform:translate(8px,-14px) scale(1.15)}}

/* regarde autour, par petits à-coups */
.ar-look .ar-head{animation:ar-lookh 1.8s cubic-bezier(.23,1,.32,1) 1}
@keyframes ar-lookh{0%,15%{transform:rotate(0)}22%,45%{transform:rotate(-14deg)}52%,75%{transform:rotate(10deg)}82%,100%{transform:rotate(0)}}
.ar-look .ar-lookp{animation:ar-lookp 1.8s cubic-bezier(.23,1,.32,1) 1}
@keyframes ar-lookp{0%,15%{transform:translate(0,0)}22%,45%{transform:translate(-2.4px,0)}52%,75%{transform:translate(2.4px,-.5px)}82%,100%{transform:translate(0,0)}}

/* s'ébouriffe */
.ar-ruffle .ar-rig{animation:ar-ruffle .7s cubic-bezier(.36,.07,.19,.97) 1}
@keyframes ar-ruffle{
  0%{transform:scale(1) rotate(0)}
  12%{transform:scale(1.13,1.05) rotate(-7deg)}
  26%{transform:scale(1.1,1.04) rotate(7deg)}
  40%{transform:scale(1.08,1.03) rotate(-6deg)}
  54%{transform:scale(1.05,1.02) rotate(5deg)}
  68%{transform:scale(1.02,1.01) rotate(-3deg)}
  100%{transform:scale(1) rotate(0)}}
.ar-ruffle .ar-crest{animation:ar-crest .14s ease-in-out 5}
.ar-feather{transform-box:fill-box;transform-origin:center;animation:ar-feather .9s cubic-bezier(.23,1,.32,1) 1 both}
@keyframes ar-feather{0%{opacity:0;transform:translate(0,0) rotate(0)}15%{opacity:1}100%{opacity:0;transform:translate(var(--fx),var(--fy)) rotate(var(--fr))}}

@media (prefers-reduced-motion:reduce){
  .ar,.ar *{animation:none!important}
}
`;