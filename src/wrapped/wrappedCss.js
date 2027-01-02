// Stile del Wrapped (design "Sector 4: Wrapped" di Edoardo), dentro .wr. Rispetto al design: animazioni solo con
// transform e opacity (niente sfocature, il cordolo scorre con translate, le barre crescono con scaleX), nomi delle
// animazioni con "wr" davanti, avviso "wtoast" (".toast" c'è già nell'app). Le linee che si disegnano usano
// stroke-dashoffset come il resto dell'app.
export const WR_CSS = `
.wr{--p-black:#0A0A0A;--p-white:#FFFFFF;--p-ink-900:#0F0F12;--p-ink-800:#17171C;--p-ink-700:#26272F;--p-ink-500:#6B6B75;--p-ink-300:#A1A1AA;
 --p-red:#FF1801;--p-gold:#F5B83D;--p-lime:#C6FF3D;--p-indigo:#1E1B4B;--p-navy:#0B1530;--p-moon:#FFD84D;--p-pink:#FF4FA3;--p-teal:#00C2A8;--p-orange:#FF6A00;--p-blue:#2563EB;--p-blue-300:#60A5FA;
 --p-scarlet:#C8102E;--p-scarlet-d:#6B0015;--p-rose:#FF4D6D;--p-violet:#4C1D95;--p-yellow:#FDE047;--p-forest:#064E3B;--p-mint-300:#6EE7B7;--p-stone:#1C1917;--p-paper:#F4F4F5;
 --p-sun1:#FF7A45;--p-sun2:#FF4F8B;--p-sea1:#00B4C6;--p-sea2:#0077B6;--p-dusk1:#2A1250;--p-dusk2:#8E3B6E;--p-sand:#F6E3B4;--p-lemon:#FFE45C;--p-melon:#FF5A6E;--p-gelato:#FFB4D2;--p-gelato-d:#FF8FC1;--p-deep:#023E8A;--p-sky:#4CC9F0;
 --p-butter:#FFE066;--p-coral:#FF6B6B;--p-mint:#2ECC71;--p-peach:#FFAF7B;--p-rust:#C2410C;--p-sunflower:#FFB703;--p-wine:#6A040F;--p-aqua:#2EC4B6;--p-abyss:#023E5A;--p-honey:#FFD166;--p-ruby:#9D0208;--p-ice:#8ECAE6;--p-navy2:#023047;--p-fuchsia:#F72585;--p-plum:#1A0010;
 --p-dark-ink:#1A1A1A;--p-sea-ink:#04293A;--p-sun-ink:#2B0B12;--p-sand-ink:#3A2A12;--p-font:"Titillium Web",system-ui,sans-serif;
 --color-text:var(--p-white);--color-muted:var(--p-ink-300);--color-line:var(--p-ink-700);--color-sheet:var(--p-ink-900);--color-sheet-2:var(--p-ink-800);--color-brand:var(--p-red);--font-ui:var(--p-font);
 position:absolute;inset:0;overflow:hidden;isolation:isolate;container-type:size;background:var(--p-black);color:var(--color-text);font-family:var(--font-ui);-webkit-user-select:none;user-select:none}
.wr *{box-sizing:border-box}
.wr button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;touch-action:manipulation}
.wr :focus-visible{outline:2px solid currentColor;outline-offset:3px}
.wr.st .k-intro{--bg:var(--p-black);--ink:var(--p-white);--acc:var(--p-red);--hl:var(--p-red)}
.wr.st .k-laps{--bg:var(--p-indigo);--ink:var(--p-white);--acc:var(--p-lime);--hl:var(--p-lime)}
.wr.st .k-night{--bg:var(--p-navy);--ink:var(--p-white);--acc:var(--p-moon);--hl:var(--p-moon)}
.wr.st .k-words{--bg:var(--p-pink);--ink:var(--p-black);--acc:var(--p-black);--sh:var(--p-white);--hl:var(--p-pink)}
.wr.st .k-driver{--bg:var(--p-scarlet);--bg2:var(--p-scarlet-d);--ink:var(--p-white);--acc:var(--p-white);--sh:var(--p-black);--hl:var(--p-rose)}
.wr.st .k-moment{--bg:var(--p-violet);--ink:var(--p-white);--acc:var(--p-yellow);--hl:var(--p-yellow)}
.wr.st .k-streak{--bg:var(--p-forest);--ink:var(--p-white);--acc:var(--p-mint-300);--hl:var(--p-mint-300)}
.wr.st .k-ads{--bg:var(--p-gold);--ink:var(--p-black);--acc:var(--p-black);--sh:var(--p-white);--hl:var(--p-gold)}
.wr.st .k-preds{--bg:var(--p-teal);--ink:var(--p-black);--acc:var(--p-black);--sh:var(--p-white);--hl:var(--p-teal)}
.wr.st .k-fanta{--bg:var(--p-orange);--ink:var(--p-black);--acc:var(--p-black);--sh:var(--p-white);--hl:var(--p-orange)}
.wr.st .k-elo{--bg:var(--p-black);--ink:var(--p-white);--acc:var(--p-red);--hl:var(--p-red)}
.wr.st .k-chat{--bg:var(--p-blue);--ink:var(--p-white);--acc:var(--p-lime);--hl:var(--p-blue-300)}
.wr.st .k-trophies{--bg:var(--p-stone);--ink:var(--p-white);--acc:var(--p-gold);--hl:var(--p-gold)}
.wr.st .k-gp{--bg:var(--p-paper);--ink:var(--p-black);--acc:var(--p-red);--hl:var(--p-red)}
.wr.st .k-sum{--bg:var(--p-black);--ink:var(--p-white);--acc:var(--p-red);--hl:var(--p-red)}
.wr.es .k-intro{--bg:var(--p-sun1);--bg2:var(--p-sun2);--ink:var(--p-sun-ink);--acc:var(--p-white);--sh:var(--p-sun-ink);--hl:var(--p-butter)}
.wr.es .k-laps{--bg:var(--p-sea1);--bg2:var(--p-sea2);--ink:var(--p-sea-ink);--acc:var(--p-sea-ink);--sh:var(--p-white);--hl:var(--p-butter)}
.wr.es .k-night{--bg:var(--p-dusk1);--bg2:var(--p-dusk2);--ink:var(--p-white);--acc:var(--p-peach);--hl:var(--p-peach)}
.wr.es .k-words{--bg:var(--p-sand);--ink:var(--p-sand-ink);--acc:var(--p-rust);--sh:var(--p-white);--hl:var(--p-coral)}
.wr.es .k-driver{--bg:var(--p-coral);--ink:var(--p-dark-ink);--acc:var(--p-dark-ink);--sh:var(--p-white);--hl:var(--p-coral)}
.wr.es .k-moment{--bg:var(--p-sunflower);--ink:var(--p-dark-ink);--acc:var(--p-wine);--sh:var(--p-white);--hl:var(--p-sunflower)}
.wr.es .k-streak{--bg:var(--p-aqua);--ink:var(--p-dark-ink);--acc:var(--p-abyss);--sh:var(--p-white);--hl:var(--p-aqua)}
.wr.es .k-ads{--bg:var(--p-lemon);--ink:var(--p-dark-ink);--acc:var(--p-dark-ink);--sh:var(--p-coral);--hl:var(--p-lemon)}
.wr.es .k-preds{--bg:var(--p-melon);--ink:var(--p-dark-ink);--acc:var(--p-dark-ink);--sh:var(--p-white);--hl:var(--p-melon)}
.wr.es .k-fanta{--bg:var(--p-gelato);--ink:var(--p-dark-ink);--acc:var(--p-dark-ink);--sh:var(--p-white);--hl:var(--p-gelato-d)}
.wr.es .k-elo{--bg:var(--p-deep);--ink:var(--p-white);--acc:var(--p-butter);--hl:var(--p-butter)}
.wr.es .k-chat{--bg:var(--p-sky);--ink:var(--p-dark-ink);--acc:var(--p-dark-ink);--sh:var(--p-white);--hl:var(--p-sky)}
.wr.es .k-trophies{--bg:var(--p-honey);--ink:var(--p-dark-ink);--acc:var(--p-ruby);--sh:var(--p-white);--hl:var(--p-honey)}
.wr.es .k-gp{--bg:var(--p-ice);--ink:var(--p-dark-ink);--acc:var(--p-navy2);--sh:var(--p-white);--hl:var(--p-ice)}
.wr.es .k-sum{--bg:var(--p-sun1);--bg2:var(--p-sun2);--ink:var(--p-sun-ink);--acc:var(--p-white);--sh:var(--p-sun-ink);--hl:var(--p-butter)}
.wr .top{position:absolute;inset:0 0 auto 0;z-index:5;padding:calc(10px + env(safe-area-inset-top,0px)) 10px 0}
.wr .bars{display:flex;gap:3px}.wr .bar{flex:1;height:3px;border-radius:2px;background:rgba(127,127,127,.35);overflow:hidden}.wr .bar i{display:block;height:100%;background:currentColor;transform-origin:left;transform:scaleX(0)}
.wr .hdr{display:flex;align-items:center;gap:2px;margin-top:6px}
.wr .brand{flex:1;min-width:0;font:italic 900 15px/1 var(--font-ui);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wr .brand span{font-weight:700;opacity:.75}
.wr .ib{width:44px;height:44px;flex:none;border:0;border-radius:12px;background:transparent;display:grid;place-items:center;color:inherit}
.wr .ib:active{transform:scale(.92)}
.wr .stage{position:absolute;inset:0}
.wr .sl{position:absolute;inset:0;display:flex;flex-direction:column;padding:calc(78px + env(safe-area-inset-top,0px)) 22px 0;background:linear-gradient(165deg,var(--bg),var(--bg2,var(--bg)));color:var(--ink);opacity:0;visibility:hidden;overflow:hidden;transition:opacity .3s,visibility .3s}
.wr .sl.on{opacity:1;visibility:visible}
.wr .bgl{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.wr .lay{position:relative;z-index:1;flex:1;min-height:0;display:flex;flex-direction:column}
.wr .txt{flex:none}
.wr .kick{margin:0;font:700 19px/1.25 var(--font-ui)}
.wr .big{margin:4px 0 0;font:italic 900 min(100px,11.5cqh,25cqw)/.92 var(--font-ui);color:var(--acc);letter-spacing:-.03em;font-variant-numeric:tabular-nums;white-space:nowrap;text-shadow:5px 5px 0 var(--sh,transparent)}
.wr .big.word{font-size:min(76px,9cqh,18cqw);letter-spacing:-.02em}
.wr .unit{margin:6px 0 0;font:italic 900 min(28px,3.6cqh)/1.1 var(--font-ui)}
.wr .sub{margin:10px 0 0;font:600 16px/1.4 var(--font-ui);max-width:32ch}.wr .sub b{font-weight:900}
.wr .est{margin:8px 0 0;font-size:12px;font-weight:700;opacity:.7}
.wr .vis{position:relative;flex:1;min-height:110px;margin:12px 0 4px;display:grid;place-items:center;overflow:hidden}
.wr .vis>svg{width:100%;height:100%;display:block}
.wr .act{position:relative;z-index:2;flex:none;display:flex;gap:10px;padding:8px 0 calc(18px + env(safe-area-inset-bottom,0px))}
.wr .act .det{flex:1;height:48px;border-radius:99px;border:0;background:var(--ink);color:var(--bg);font-weight:900;font-size:15px;display:flex;align-items:center;justify-content:center;gap:8px}
.wr .act .ic{width:48px;height:48px;flex:none;border-radius:50%;border:2px solid currentColor;background:transparent;display:grid;place-items:center}
.wr .act button:active{transform:scale(.96)}
.wr .sl.on .kick{animation:wrRise .5s .15s cubic-bezier(.2,.8,.2,1) both}
.wr .sl.on .big{animation:wrSlam .6s .35s cubic-bezier(.2,.9,.25,1.25) both}
.wr .sl.on .unit{animation:wrRise .5s .6s cubic-bezier(.2,.8,.2,1) both}
.wr .sl.on .sub,.wr .sl.on .est{animation:wrRise .5s 1s cubic-bezier(.2,.8,.2,1) both}
.wr .sl.on .act{animation:wrRise .5s 1.4s ease-out both}
@keyframes wrRise{from{transform:translateY(16px);opacity:0}}
@keyframes wrSlam{from{transform:scale(1.5) skewX(-10deg);opacity:0}}
@keyframes wrPop{from{transform:scale(0);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes wrDraw{to{stroke-dashoffset:0}}
@keyframes wrFade{from{opacity:0}to{opacity:1}}
.wr .k-intro .lay{justify-content:center;text-align:center;padding-bottom:110px}
.wr .gantry{display:flex;gap:8px;justify-content:center;padding:12px;border-radius:16px;background:#111;border:2px solid #222;width:max-content;margin:0 auto}
.wr .pod{display:flex;flex-direction:column;gap:7px;padding:7px;border-radius:10px;background:#000}.wr .pod i{position:relative;width:28px;height:28px;border-radius:50%;background:#2a0805}
.wr .pod i::after{content:"";position:absolute;inset:0;border-radius:50%;background:var(--color-brand);box-shadow:0 0 18px var(--color-brand),0 0 40px rgba(255,24,1,.5);opacity:0;transition:opacity .12s}
.wr .pod.lit i::after{opacity:1}
.wr .pod.green i::after{opacity:1;background:var(--p-mint);box-shadow:0 0 18px var(--p-mint),0 0 40px rgba(46,204,113,.5)}
.wr .title{margin:min(48px,5cqh) 0 0;font:italic 900 min(74px,8.6cqh,19cqw)/.9 var(--font-ui);letter-spacing:-.02em}
.wr .title span{display:block;opacity:0}.wr .title .w{color:var(--acc);text-shadow:4px 4px 0 var(--sh,transparent)}
.wr .k-intro.go .title span{opacity:1;animation:wrSlam .55s cubic-bezier(.2,.9,.25,1.2) both;animation-delay:calc(var(--i)*.12s)}
.wr .tap{margin:20px 0 0;font-weight:700;font-size:15px;opacity:0}.wr .k-intro.go .tap{opacity:.85;animation:wrRise .5s 1s both}
.wr .kerb{position:absolute;left:-30%;right:-30%;height:40px;background:repeating-linear-gradient(90deg,var(--color-brand) 0 40px,var(--p-white) 40px 80px);transform:rotate(-8deg);animation:wrKerb 1.2s linear infinite;opacity:0}
.wr .k-intro.go .kerb,.wr .k-sum .kerb{opacity:1;transition:opacity .3s}
@keyframes wrKerb{from{transform:rotate(-8deg) translateX(0)}to{transform:rotate(-8deg) translateX(80px)}}
.wr .flash{position:absolute;inset:0;background:var(--p-white);opacity:0;pointer-events:none;z-index:3}.wr .k-intro.go .flash{animation:wrFl .5s ease-out}@keyframes wrFl{0%{opacity:.9}100%{opacity:0}}
.wr .trk,.wr .ln,.wr .arc{stroke-dashoffset:1}.wr .trk,.wr .ln{stroke-dasharray:1}
.wr .sl.on .trk{animation:wrDraw 1.8s .3s cubic-bezier(.5,0,.2,1) forwards}
.wr .car{opacity:0}.wr .sl.on .car{animation:wrPop .3s 2s forwards}
.wr .star{position:absolute;width:3px;height:3px;border-radius:50%;background:var(--p-white);animation:wrTw 2.4s ease-in-out infinite}@keyframes wrTw{50%{opacity:.15}}
.wr .zz{font:italic 900 22px var(--font-ui);fill:var(--acc);animation:wrZz 3s ease-in infinite;opacity:0;transform-box:fill-box}@keyframes wrZz{0%{transform:translate(0,0) scale(.6);opacity:0}20%{opacity:1}100%{transform:translate(26px,-60px) scale(1.3);opacity:0}}
.wr .clock{transform-box:fill-box;transform-origin:center}.wr .sl.on .clock{animation:wrRing .5s 1.2s ease-in-out 4}@keyframes wrRing{25%{transform:rotate(-14deg)}75%{transform:rotate(14deg)}}
.wr .marq{position:absolute;left:-40%;right:-40%;top:50%;transform:translateY(-50%) rotate(-9deg);display:flex;flex-direction:column;gap:6px}
.wr .row{white-space:nowrap;font:italic 900 min(42px,5cqh)/1 var(--font-ui);animation:wrMq 16s linear infinite}.wr .row:nth-child(even){animation-direction:reverse;-webkit-text-stroke:2px var(--ink);color:transparent}
@keyframes wrMq{to{transform:translateX(-50%)}}
.wr .cell{opacity:0}.wr .sl.on .cell{animation:wrFade .3s forwards;animation-delay:calc(.6s + var(--c)*28ms)}
.wr .hot{transform-box:fill-box;transform-origin:center;animation:wrHot 1.4s 2s ease-in-out infinite}@keyframes wrHot{50%{transform:scale(1.5)}}
.wr .adwrap{position:relative;width:200px;height:150px}
.wr .adc{position:absolute;left:5px;width:190px;height:116px;border-radius:14px;background:var(--p-white);border:3px solid var(--ink);display:grid;place-items:center;text-align:center;font:italic 900 30px/1 var(--font-ui);color:var(--ink);box-shadow:6px 6px 0 var(--ink)}
.wr .adc small{display:block;font:700 12px var(--font-ui);opacity:.6}
.wr .sl.on .adc{animation:wrAway .7s cubic-bezier(.6,0,.8,.5) both;animation-delay:calc(1.4s + var(--i)*.3s)}@keyframes wrAway{to{transform:translate(var(--x),-420px) rotate(var(--r));opacity:0}}
.wr .crown{position:absolute;inset:0;margin:auto;width:110px;height:110px;opacity:0}.wr .sl.on .crown{animation:wrPop .5s 3.1s cubic-bezier(.2,.9,.3,1.4) forwards}
.wr .ring{transform:rotate(-90deg);transform-origin:60px 60px}
.wr .arc{stroke-dasharray:var(--p) 100;stroke-dashoffset:var(--p)}.wr .sl.on .arc{animation:wrDraw 1.4s .9s cubic-bezier(.3,.7,.2,1) forwards}
.wr .dart{opacity:0}.wr .sl.on .dart{animation:wrDart .35s cubic-bezier(.2,.9,.3,1.2) forwards;animation-delay:calc(1.9s + var(--i)*.25s)}@keyframes wrDart{from{transform:translate(50px,-50px);opacity:0}to{transform:none;opacity:1}}
.wr .slots{display:flex;gap:10px}
.wr .reel{width:92px;height:84px;border-radius:14px;background:var(--p-white);border:3px solid var(--ink);overflow:hidden;box-shadow:5px 5px 0 var(--ink)}
.wr .strip b{height:78px;display:grid;place-items:center;font:italic 900 32px/1 var(--font-ui);color:var(--p-black)}
.wr .sl.on .strip{animation:wrSpin var(--d) .4s cubic-bezier(.15,.6,.2,1) both}@keyframes wrSpin{from{transform:translateY(0)}to{transform:translateY(var(--y))}}
.wr .sl.on .ln{animation:wrDraw 2.4s .5s cubic-bezier(.45,0,.2,1) forwards}
.wr .area{opacity:0}.wr .sl.on .area{animation:wrFade .8s 2.6s forwards}
.wr .pk{opacity:0}.wr .sl.on .pk{animation:wrFade .3s 2.2s forwards}
.wr .pulse{transform-box:fill-box;transform-origin:center;animation:wrPl 1.6s ease-out infinite}@keyframes wrPl{from{transform:scale(1);opacity:.6}to{transform:scale(3.2);opacity:0}}
.wr .bubs{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;gap:8px}
.wr .bub{align-self:flex-start;max-width:80%;padding:9px 13px;border-radius:18px 18px 18px 4px;background:var(--p-white);color:var(--p-black);font:700 15px/1.25 var(--font-ui);box-shadow:0 8px 20px rgba(0,0,0,.15)}
.wr .bub.me{align-self:flex-end;border-radius:18px 18px 4px 18px;background:var(--p-lime)}
.wr .sl.on .bub{animation:wrBub .4s cubic-bezier(.2,.9,.3,1.3) both;animation-delay:calc(1.2s + var(--i)*.35s)}@keyframes wrBub{from{transform:translateY(20px) scale(.6);opacity:0}}
.wr .cup{opacity:0;transform-box:fill-box;transform-origin:center bottom}.wr .sl.on .cup{animation:wrPop .4s cubic-bezier(.2,.9,.3,1.4) forwards;animation-delay:calc(.9s + var(--i)*.09s)}
.wr .gpt{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%}
.wr .gpt div{padding:14px 10px;border-radius:16px;background:var(--ink);color:var(--bg);text-align:center}
.wr .gpt b{display:block;font:italic 900 min(34px,4.4cqh)/1 var(--font-ui)}.wr .gpt small{display:block;margin-top:6px;font:700 12px/1.2 var(--font-ui)}
.wr .sl.on .gpt div{animation:wrPop .45s cubic-bezier(.2,.9,.3,1.3) both;animation-delay:calc(1.1s + var(--i)*.15s)}
.wr .helm{transform-box:fill-box;transform-origin:center}.wr .sl.on .helm{animation:wrHelIn .7s .5s cubic-bezier(.2,.9,.25,1.15) both}@keyframes wrHelIn{from{transform:translateX(80px) rotate(8deg);opacity:0}}
.wr .sun{transform-box:fill-box;transform-origin:center;animation:wrRot 18s linear infinite}@keyframes wrRot{to{transform:rotate(360deg)}}
.wr .wave{animation:wrWv 6s linear infinite}@keyframes wrWv{to{transform:translateX(-200px)}}
.wr .k-sum .lay{justify-content:safe center;overflow-y:auto;scrollbar-width:none}
.wr .card{flex:none;border-radius:24px;overflow:hidden;background:var(--color-sheet);color:var(--color-text);box-shadow:0 30px 60px -20px rgba(0,0,0,.6)}
.wr .chd{padding:16px 16px 14px;background:var(--color-brand)}.wr.es .chd{background:linear-gradient(120deg,var(--p-sun1),var(--p-sun2));color:var(--p-sun-ink)}
.wr .chd small{display:block;font:700 12px var(--font-ui);opacity:.85}.wr .chd b{display:block;margin-top:3px;font:italic 900 28px/1 var(--font-ui)}
.wr .chd em{display:inline-block;margin-top:8px;padding:4px 10px;border-radius:8px;background:rgba(0,0,0,.28);color:var(--p-white);font:italic 900 14px/1.2 var(--font-ui)}
.wr .tiles{display:grid;grid-template-columns:1fr 1fr;gap:1px;background:var(--color-line)}
.wr .tile{padding:min(11px,1.3cqh) 14px;background:var(--color-sheet)}.wr .tile small{display:block;font:700 12px var(--font-ui);color:var(--color-muted)}.wr .tile b{display:block;margin-top:2px;font:italic 900 min(24px,3cqh)/1.05 var(--font-ui);font-variant-numeric:tabular-nums}
.wr .cft{padding:9px 14px;font:italic 900 12px var(--font-ui);color:var(--color-muted);display:flex;justify-content:space-between}
.wr .sl.on .card{animation:wrCardIn .7s .1s cubic-bezier(.2,.9,.25,1.1) both}@keyframes wrCardIn{from{transform:translateY(50px) rotate(-3deg);opacity:0}}
.wr .sacts{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:12px 0 calc(18px + env(safe-area-inset-bottom,0px));position:relative;z-index:2}
.wr .sacts button{height:48px;border-radius:99px;border:2px solid currentColor;background:transparent;font-weight:900;font-size:14px;display:flex;align-items:center;justify-content:center;gap:6px}
.wr .sacts .pri{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.wr .scrim{position:absolute;inset:0;z-index:20;background:rgba(0,0,0,.55);opacity:0;pointer-events:none;transition:opacity .2s}.wr .scrim.on{opacity:1;pointer-events:auto}
.wr .sheet{position:absolute;left:0;right:0;bottom:0;z-index:21;max-height:82%;display:flex;flex-direction:column;border-radius:24px 24px 0 0;background:var(--color-sheet);color:var(--color-text);transform:translateY(105%);transition:transform .3s cubic-bezier(.2,.8,.2,1)}
.wr .sheet.on{transform:none}
.wr .grab{width:40px;height:4px;border-radius:2px;background:var(--color-line);margin:8px auto 0}
.wr .shh{display:flex;align-items:center;gap:8px;padding:8px 10px 6px 18px}.wr .shh h2{flex:1;margin:0;font:italic 900 20px/1.1 var(--font-ui)}
.wr .shb{flex:1;min-height:0;overflow-y:auto;padding:4px 18px 8px;overscroll-behavior:contain}
.wr .shf{display:flex;gap:8px;padding:10px 18px calc(18px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--color-line)}
.wr .shf button{flex:1;height:48px;border-radius:14px;border:1px solid var(--color-line);background:var(--color-sheet-2);font-weight:900;font-size:14px;display:flex;align-items:center;justify-content:center;gap:8px}
.wr .shf .pri{background:var(--hl,var(--color-brand));color:var(--p-black);border-color:transparent}
.wr .ds{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:8px;margin:6px 0 14px}
.wr .ds div{padding:10px 12px;border-radius:14px;background:var(--color-sheet-2);border:1px solid var(--color-line)}.wr .ds small{display:block;font:700 12px/1.2 var(--font-ui);color:var(--color-muted)}.wr .ds b{display:block;margin-top:4px;font:italic 900 22px/1.05 var(--font-ui)}
.wr .dh3{margin:16px 0 8px;font:italic 900 15px var(--font-ui)}
.wr .dn{margin:10px 0 0;font-size:13px;line-height:1.45;color:var(--color-muted)}
.wr .hb{display:flex;flex-direction:column;gap:7px}
.wr .hr{display:grid;grid-template-columns:92px 1fr 64px;align-items:center;gap:8px;font-size:13px}.wr .hr span{color:var(--color-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.wr .hr em{font-style:normal;font-weight:900;text-align:right}
.wr .hr i{height:10px;border-radius:5px;background:var(--color-sheet-2);overflow:hidden}.wr .hr i b{display:block;height:100%;width:var(--w);border-radius:5px;background:var(--hl);transform-origin:left}
.wr .sheet.on .hr i b{animation:wrGrow .7s cubic-bezier(.2,.8,.2,1) both}@keyframes wrGrow{from{transform:scaleX(0)}}
.wr .vb{width:100%;height:auto;display:block}
.wr .tl{display:flex;flex-direction:column}.wr .tl div{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid var(--color-line);font-size:14px}.wr .tl b{font-weight:900}.wr .tl span{color:var(--color-muted)}
.wr .tg{display:grid;grid-template-columns:1fr 1fr;gap:8px}.wr .tg div{padding:10px;border-radius:14px;background:var(--color-sheet-2);border:1px solid var(--color-line);font-size:12px;color:var(--color-muted)}.wr .tg b{display:block;font:italic 900 15px/1.2 var(--font-ui);color:var(--color-text)}.wr .tg .off{opacity:.45}.wr .tg .off b::after{content:" · da vincere";font:700 11px var(--font-ui);color:var(--color-muted)}
.wr .wtoast{position:absolute;left:50%;bottom:96px;z-index:30;transform:translate(-50%,16px);opacity:0;padding:10px 16px;border-radius:12px;background:var(--p-white);color:var(--p-black);font-weight:700;font-size:14px;transition:transform .2s,opacity .2s;pointer-events:none;white-space:nowrap}
.wr .wtoast.on{transform:translate(-50%,0);opacity:1}
.wr.paused .sl,.wr.paused .sl *{animation-play-state:paused!important}
@media (prefers-reduced-motion:reduce){.wr *,.wr *::before,.wr *::after{animation:none!important;transition:none!important}
 .wr .title span,.wr .tap,.wr .kerb,.wr .car,.wr .crown,.wr .dart,.wr .area,.wr .pk,.wr .cell,.wr .cup{opacity:1!important}.wr .trk,.wr .ln,.wr .arc{stroke-dashoffset:0!important}.wr .adc{display:none}}
`;
