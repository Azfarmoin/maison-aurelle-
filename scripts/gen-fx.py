# Generates src/app/fx.css and src/lib/fxList.ts : 100 distinct effects.
import json
EASE="cubic-bezier(.16,1,.3,1)"
G="linear-gradient(currentColor,currentColor)"
H=[ # (name, base css, hover css)
("lift","","transform:translateY(-6px);box-shadow:0 14px 24px -12px rgba(13,20,17,.35)"),
("sink","","transform:translateY(3px) scale(.98)"),
("grow","","transform:scale(1.06)"),
("shrink","","transform:scale(.94)"),
("tilt-left","","transform:rotate(-3deg)"),
("tilt-right","","transform:rotate(3deg)"),
("skew-x","","transform:skewX(-8deg)"),
("skew-y","","transform:skewY(6deg)"),
("lean-back","transform:perspective(500px)","transform:perspective(500px) rotateX(24deg)"),
("turn","transform:perspective(500px)","transform:perspective(500px) rotateY(24deg)"),
("swing","transform-origin:top center","transform:rotate(8deg)"),
("nudge-right","","transform:translateX(8px)"),
("nudge-left","","transform:translateX(-8px)"),
("ring-out","box-shadow:0 0 0 0 rgba(181,59,34,.5)","box-shadow:0 0 0 10px rgba(181,59,34,0)"),
("glow","","box-shadow:0 0 26px rgba(181,59,34,.45)"),
("invert","","filter:invert(1)"),
("colour-up","filter:grayscale(1)","filter:grayscale(0)"),
("warm-up","filter:sepia(.9)","filter:sepia(0)"),
("sharpen","filter:blur(2px)","filter:blur(0)"),
("brighten","","filter:brightness(1.18)"),
("contrast","","filter:contrast(1.25)"),
("saturate","","filter:saturate(1.5)"),
("hue-turn","","filter:hue-rotate(80deg)"),
("wake","opacity:.72","opacity:1"),
("track-out","","letter-spacing:.14em"),
("underline-sweep",f"background:{G} 0 100%/0 1px no-repeat",f"background-size:100% 1px"),
("overline-sweep",f"background:{G} 0 0/0 1px no-repeat","background-size:100% 1px"),
("strike-draw",f"background:{G} 0 52%/0 1px no-repeat","background-size:100% 1px"),
("fill-left",f"background:linear-gradient(#0d1411,#0d1411) 0 0/0 100% no-repeat","background-size:100% 100%;color:#f3f3ef"),
("fill-up",f"background:linear-gradient(#0d1411,#0d1411) 0 100%/100% 0 no-repeat","background-size:100% 100%;color:#f3f3ef"),
("fill-diagonal","background:linear-gradient(115deg,#0d1411 50%,transparent 50%) 100% 0/250% 100% no-repeat","background-position:0 0;color:#f3f3ef"),
("outline-grow","outline:1px solid transparent;outline-offset:0","outline-color:#0d1411;outline-offset:6px"),
("outline-pull","outline:1px solid #0d1411;outline-offset:10px","outline-offset:0"),
("inset-flood","box-shadow:inset 0 0 0 1px #0d1411","box-shadow:inset 0 0 0 40px #0d1411;color:#f3f3ef"),
("text-glow","","text-shadow:0 0 14px rgba(181,59,34,.6)"),
("text-extrude","","text-shadow:1px 1px 0 #b53b22,2px 2px 0 #b53b22,3px 3px 0 #b53b22"),
("spot-grow","background:radial-gradient(circle,#c7cec7 0,transparent 0) 50% 50%/100% 100% no-repeat","background:radial-gradient(circle,#c7cec7 0,#c7cec7 70%,transparent 71%) 50% 50%/100% 100% no-repeat"),
("stripes-run","background:repeating-linear-gradient(45deg,transparent 0 8px,rgba(13,20,17,.1) 8px 16px) 0 0/32px 32px","background-position:32px 0"),
("sheen","background:linear-gradient(100deg,transparent 35%,rgba(255,255,255,.55) 50%,transparent 65%) 160% 0/250% 100% no-repeat","background-position:-60% 0"),
]
def K(name,frames,dur="1s",ease=EASE,it="1",extra=""): return (name,frames,dur,ease,it,extra)
A=[
K("fade-in","from{opacity:0}to{opacity:1}"),
K("rise","from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}"),
K("drop","from{opacity:0;transform:translateY(-40px)}to{opacity:1;transform:none}"),
K("slide-left","from{opacity:0;transform:translateX(60px)}to{opacity:1;transform:none}"),
K("slide-right","from{opacity:0;transform:translateX(-60px)}to{opacity:1;transform:none}"),
K("zoom-in","from{opacity:0;transform:scale(.6)}to{opacity:1;transform:none}"),
K("zoom-out","from{opacity:0;transform:scale(1.5)}to{opacity:1;transform:none}"),
K("rotate-in","from{opacity:0;transform:rotate(-120deg) scale(.5)}to{opacity:1;transform:none}"),
K("flip-in-x","from{opacity:0;transform:perspective(600px) rotateX(-90deg)}to{opacity:1;transform:perspective(600px)}"),
K("flip-in-y","from{opacity:0;transform:perspective(600px) rotateY(-90deg)}to{opacity:1;transform:perspective(600px)}"),
K("swing-in","from{opacity:0;transform:perspective(600px) rotateX(-70deg)}60%{transform:perspective(600px) rotateX(15deg)}to{opacity:1;transform:perspective(600px)}","1.1s","ease-out","1","transform-origin:top center"),
K("bounce-in","0%{opacity:0;transform:scale(.3)}50%{opacity:1;transform:scale(1.08)}70%{transform:scale(.95)}100%{transform:scale(1)}","1s","ease"),
K("elastic-in","0%{opacity:0;transform:translateY(60px)}55%{opacity:1;transform:translateY(-14px)}75%{transform:translateY(6px)}100%{transform:none}","1.1s","ease-out"),
K("blur-in","from{opacity:0;filter:blur(14px)}to{opacity:1;filter:blur(0)}"),
K("skew-in","from{opacity:0;transform:skewX(25deg) translateX(40px)}to{opacity:1;transform:none}"),
K("clip-up","from{clip-path:inset(100% 0 0 0)}to{clip-path:inset(0)}","1.1s"),
K("clip-down","from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0)}","1.1s"),
K("clip-left","from{clip-path:inset(0 0 0 100%)}to{clip-path:inset(0)}","1.1s"),
K("clip-right","from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}","1.1s"),
K("clip-circle","from{clip-path:circle(0 at 50% 50%)}to{clip-path:circle(75% at 50% 50%)}","1.2s"),
K("clip-diamond","from{clip-path:polygon(50% 50%,50% 50%,50% 50%,50% 50%)}to{clip-path:polygon(50% -50%,150% 50%,50% 150%,-50% 50%)}","1.2s"),
K("clip-slant","from{clip-path:polygon(0 0,0 0,-30% 100%,-30% 100%)}to{clip-path:polygon(0 0,130% 0,100% 100%,-30% 100%)}","1.1s"),
K("clip-split-x","from{clip-path:inset(0 50% 0 50%)}to{clip-path:inset(0)}","1.1s"),
K("clip-split-y","from{clip-path:inset(50% 0 50% 0)}to{clip-path:inset(0)}","1.1s"),
K("stretch-x","from{transform:scaleX(0)}to{transform:scaleX(1)}","1s","","1","transform-origin:left"),
K("stretch-y","from{transform:scaleY(0)}to{transform:scaleY(1)}","1s","","1","transform-origin:top"),
K("unfold","from{opacity:0;transform:perspective(700px) rotateX(-90deg)}to{opacity:1;transform:perspective(700px)}","1s","","1","transform-origin:top"),
K("door-open","from{opacity:0;transform:perspective(700px) rotateY(-90deg)}to{opacity:1;transform:perspective(700px)}","1s","","1","transform-origin:left"),
K("curtain-in","from{opacity:0;transform:perspective(700px) rotateY(90deg)}to{opacity:1;transform:perspective(700px)}","1s","","1","transform-origin:right"),
K("roll-in","from{opacity:0;transform:translateX(-120px) rotate(-360deg)}to{opacity:1;transform:none}","1.1s"),
K("spiral-in","from{opacity:0;transform:rotate(540deg) scale(0)}to{opacity:1;transform:none}","1.2s"),
K("tada","0%,100%{transform:scale(1)}10%,20%{transform:scale(.9) rotate(-3deg)}30%,50%,70%,90%{transform:scale(1.1) rotate(3deg)}40%,60%,80%{transform:scale(1.1) rotate(-3deg)}","1s","ease"),
K("wobble","0%{transform:none}15%{transform:translateX(-14%) rotate(-5deg)}30%{transform:translateX(10%) rotate(3deg)}45%{transform:translateX(-8%) rotate(-3deg)}60%{transform:translateX(4%) rotate(2deg)}100%{transform:none}","1s","ease"),
K("jello","0%,100%{transform:none}30%{transform:skew(-12deg,-12deg)}40%{transform:skew(8deg,8deg)}50%{transform:skew(-5deg,-5deg)}65%{transform:skew(2deg,2deg)}","1s","ease"),
K("rubber","0%{transform:scale(1)}30%{transform:scale(1.25,.75)}40%{transform:scale(.75,1.25)}50%{transform:scale(1.15,.85)}65%{transform:scale(.95,1.05)}100%{transform:scale(1)}","1s","ease"),
K("shake-x","0%,100%{transform:none}20%,60%{transform:translateX(-8px)}40%,80%{transform:translateX(8px)}",".6s","ease"),
K("shake-y","0%,100%{transform:none}20%,60%{transform:translateY(-6px)}40%,80%{transform:translateY(6px)}",".6s","ease"),
K("heartbeat","0%,100%{transform:scale(1)}14%{transform:scale(1.18)}28%{transform:scale(1)}42%{transform:scale(1.18)}70%{transform:scale(1)}","1.2s","ease"),
K("flash","0%,50%,100%{opacity:1}25%,75%{opacity:0}","1s","linear"),
K("pulse-once","0%{transform:scale(1)}50%{transform:scale(1.12)}100%{transform:scale(1)}",".7s","ease"),
K("float","0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}","4s","ease-in-out","infinite"),
K("spin","to{transform:rotate(360deg)}","8s","linear","infinite"),
K("breathe","0%,100%{transform:scale(1);opacity:.85}50%{transform:scale(1.05);opacity:1}","4s","ease-in-out","infinite"),
K("sway","0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}","3.5s","ease-in-out","infinite","transform-origin:top center"),
K("bob","0%,100%{transform:translateY(0) rotate(0)}25%{transform:translateY(-5px) rotate(-1deg)}75%{transform:translateY(4px) rotate(1deg)}","3s","ease-in-out","infinite"),
K("orbit","from{transform:rotate(0) translateX(10px) rotate(0)}to{transform:rotate(360deg) translateX(10px) rotate(-360deg)}","5s","linear","infinite"),
K("glitch","0%,100%{transform:none;clip-path:inset(0)}20%{transform:translate(-4px,2px);clip-path:inset(10% 0 60% 0)}40%{transform:translate(4px,-2px);clip-path:inset(55% 0 10% 0)}60%{transform:translate(-2px,0);clip-path:inset(30% 0 30% 0)}80%{transform:translate(3px,1px);clip-path:inset(0)}",".7s","steps(2,end)"),
K("type-on","from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}","1.6s","steps(18,end)"),
K("stripe-flow","to{background-position:64px 0}","1.6s","linear","infinite","background:repeating-linear-gradient(90deg,rgba(13,20,17,.12) 0 16px,transparent 16px 32px);background-size:64px 100%"),
K("gradient-text","to{background-position:200% 0}","4s","linear","infinite","background:linear-gradient(90deg,#0d1411,#b53b22,#1d352d,#0d1411) 0 0/200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent"),
K("shimmer","to{background-position:-200% 0}","1.8s","linear","infinite","background:linear-gradient(90deg,#e9eae5 25%,#f6f6f2 50%,#e9eae5 75%) 200% 0/200% 100%"),
K("ripple","0%{box-shadow:0 0 0 0 rgba(181,59,34,.5)}100%{box-shadow:0 0 0 24px rgba(181,59,34,0)}","1s","ease-out"),
K("caret","0%,100%{box-shadow:2px 0 0 0 #0d1411}50%{box-shadow:2px 0 0 0 transparent}","1s","steps(1)","infinite"),
K("lens","from{opacity:0;filter:blur(10px);transform:scale(1.3)}to{opacity:1;filter:blur(0);transform:none}","1.2s"),
K("focus-pull","from{opacity:0;filter:blur(12px);letter-spacing:.3em}to{opacity:1;filter:blur(0);letter-spacing:inherit}","1.3s"),
K("light-sweep","from{background-position:-150% 0}to{background-position:250% 0}","1.4s","ease","1","background:linear-gradient(100deg,transparent 40%,rgba(255,255,255,.7) 50%,transparent 60%) -150% 0/200% 100% no-repeat"),
K("tilt-in","from{opacity:0;transform:perspective(700px) rotateX(45deg) translateY(40px)}to{opacity:1;transform:perspective(700px)}","1.1s"),
K("pop-rotate","0%{opacity:0;transform:scale(0) rotate(-45deg)}70%{transform:scale(1.15) rotate(5deg)}100%{opacity:1;transform:none}","900ms","ease-out"),
K("drift-in","from{opacity:0;transform:translate(-30px,30px) rotate(-4deg)}to{opacity:1;transform:none}","1.2s"),
K("squash-drop","0%{opacity:0;transform:translateY(-80px) scale(.9,1.1)}60%{opacity:1;transform:translateY(0) scale(1.15,.85)}80%{transform:scale(.95,1.05)}100%{transform:none}","900ms","ease-in"),
K("zip-in","from{opacity:0;transform:translateX(-100%) skewX(-20deg)}to{opacity:1;transform:none}","700ms"),
K("corner-reveal","from{clip-path:polygon(0 0,0 0,0 0)}to{clip-path:polygon(0 0,200% 0,0 200%)}","1.2s"),
K("blinds","from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0)}","1.2s","steps(6,end)"),
K("scan-down","0%{clip-path:inset(0 0 100% 0);opacity:.2}100%{clip-path:inset(0);opacity:1}","1.4s","linear"),
]
DROP={"pulse-once","flash","zip-in","blinds","scan-down","corner-reveal","drift-in"}
A=[a for a in A if a[0] not in DROP]
# stagger / child effects
S=[("cascade-rise","translateY(28px)"),("cascade-left","translateX(-36px)"),("cascade-right","translateX(36px)"),("cascade-zoom","scale(.8)")]
FX=[]; css=["/* GENERATED by scripts/gen-fx.py — 100 effects. .fx-NAME = effect; add .play to trigger (hover effects also fire on :hover). */"]
for n,b,h in H:
    css.append(f".fx-{n}{{transition:all .6s {EASE};{b}}} .fx-{n}:hover,.fx-{n}.play{{{h}}}"); FX.append((n,"hover"))
for n,f,d,e,it,ex in A:
    kind="loop" if it=="infinite" else "enter"
    sel=f".fx-{n}" if kind=="loop" else f".fx-{n}.play"
    ea=f" {e}" if e else ""
    base=f".fx-{n}{{{ex}}}" if ex else ""
    css.append(f"@keyframes fxk-{n}{{{f}}} {base} {sel}{{animation:fxk-{n} {d}{ea} {it} both}}"); FX.append((n,kind))
for n,t in S:
    css.append(f".fx-{n}.play>*{{animation:fxk-{n} .9s {EASE} both}} "+" ".join(f".fx-{n}.play>*:nth-child({i}){{animation-delay:{i*.08:.2f}s}}" for i in range(1,9))+f" @keyframes fxk-{n}{{from{{opacity:0;transform:{t}}}to{{opacity:1;transform:none}}}}"); FX.append((n,"stagger"))
css.append('@media (prefers-reduced-motion: reduce){[class*="fx-"],[class*="fx-"]>*{animation:none!important;transition:none!important;clip-path:none!important}}')
assert len(FX)==100 and len({n for n,_ in FX})==100,(len(FX))
open("/tmp/maison/src/app/fx.css","w").write("\n".join(css)+"\n")
print(len(FX), {k:sum(1 for _,x in FX if x==k) for k in ("hover","enter","loop","stagger")})
