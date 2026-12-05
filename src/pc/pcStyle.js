// Stile della diretta PC (5/12, design "Sector 4: Diretta su PC" di Edoardo), tutto dentro .s4.
// Direzione: tecnica / muretto box. Viola = miglior tempo assoluto (convenzione dei tempi F1).
// Animazioni solo transform e opacity; con "Rimuovi animazioni" ferme.
const FONT = "'Titillium Web', system-ui, sans-serif";
const MONO = "ui-monospace, 'JetBrains Mono', SFMono-Regular, Menlo, Consolas, monospace";

const PC_CSS = `
.s4{
 --p-ink-950:#07080B;--p-ink-900:#0D0F14;--p-ink-850:#12151C;--p-ink-800:#1A1E27;--p-ink-700:#262B36;--p-ink-600:#3A404C;--p-ink-500:#5B6270;--p-ink-300:#A1A7B3;--p-ink-100:#E9ECF1;
 --bg:var(--p-ink-950);--panel:var(--p-ink-900);--raised:var(--p-ink-850);--hover:var(--p-ink-800);--line:var(--p-ink-700);--trk:var(--p-ink-600);
 --tx:var(--p-ink-100);--mut:var(--p-ink-300);--faint:#7C8392;--strong:#fff;
 --brand:#FF1801;--action:#2563EB;--action-soft:rgba(37,99,235,.22);
 --best:#B57BFF;--pb:#34D399;--norm:#FACC15;--green:#34D399;--yellow:#FACC15;--vsc:#F59E0B;--red:#FF1801;--gain:#34D399;--loss:#FF4D3A;--energy:#60A5FA;
 --gut:12px;--gap:8px;--pad:12px;--rp:14px;--rc:10px;--rch:6px;--h-top:56px;
 position:fixed;inset:0;display:grid;grid-template-rows:var(--h-top) minmax(0,1fr) auto 22px;background:var(--bg);color:var(--tx);font-family:${FONT};overflow:hidden
}
.s4.cmp{--gut:8px;--gap:6px;--pad:8px;--h-top:48px;--rp:10px}
.s4 *{box-sizing:border-box}
.s4 button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.s4 :focus-visible{outline:2px solid #fff;outline-offset:2px}
.s4 .num{font-family:${MONO};font-variant-numeric:tabular-nums}
.s4 [hidden]{display:none!important}
.s4 .top{display:flex;align-items:center;gap:12px;padding:0 var(--gut);border-bottom:1px solid var(--line);min-width:0}
.s4 .logo{width:32px;height:32px;border-radius:8px;background:var(--brand);display:grid;place-items:center;font:italic 900 14px/1 ${FONT};color:#fff;flex:none}
.s4 .brand{font-weight:700;font-size:14px;white-space:nowrap;margin-left:-4px}
.s4 .nav,.s4 .seg{display:flex;gap:2px;background:var(--panel);border:1px solid var(--line);border-radius:var(--rc);padding:3px;flex:none}
.s4 .nav button,.s4 .seg button{background:transparent;border:0;border-radius:7px;padding:5px 12px;font-size:13px;font-weight:600;color:var(--mut);white-space:nowrap}
.s4 .nav button[aria-pressed=true],.s4 .seg button[aria-pressed=true]{background:var(--hover);color:var(--strong)}
.s4 .nav button:hover,.s4 .seg button:hover{color:var(--strong)}
.s4 .seg button{display:flex;align-items:center;gap:6px;padding:5px 9px}
.s4 .seg svg{width:16px;height:12px}
.s4 .sess{min-width:0;overflow:hidden}.s4 .sess b{display:block;font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.s4 .sess span{display:block;font-size:11px;color:var(--mut);white-space:nowrap}
.s4 .lap{font-size:12px;color:var(--mut);white-space:nowrap}.s4 .lap .num{font-size:20px;font-weight:700;color:var(--strong)}
.s4 .flag{display:flex;align-items:center;gap:6px;padding:4px 10px;border-radius:99px;font-size:12px;font-weight:700;border:1px solid currentColor;color:var(--green);white-space:nowrap;flex:none}
.s4 .flag i{width:8px;height:8px;border-radius:50%;background:currentColor}
.s4 .flag.yellow,.s4 .flag.sc{color:var(--yellow)}.s4 .flag.vsc{color:var(--vsc)}.s4 .flag.red{color:var(--red)}.s4 .flag.end{color:#fff}.s4 .flag.none{color:var(--faint)}
.s4 .sp{flex:1}
.s4 .ctl{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--mut);white-space:nowrap}
.s4 .sw{position:relative;width:34px;height:20px;border-radius:99px;background:var(--hover);border:1px solid var(--line);padding:0;flex:none}
.s4 .sw::after{content:"";position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:var(--mut);transition:transform .15s}
.s4 .sw[aria-checked=true]{background:var(--action)}.s4 .sw[aria-checked=true]::after{transform:translateX(14px);background:#fff}
.s4 .icb{width:32px;height:32px;border-radius:50%;border:1px solid var(--line);background:transparent;display:grid;place-items:center;color:var(--mut);flex:none;padding:0}
.s4 .icb:hover{background:var(--hover);color:var(--strong)}
.s4 .btn{height:32px;border:1px solid var(--line);background:transparent;border-radius:8px;padding:0 12px;font-size:13px;font-weight:600;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.s4 .btn.pri,.s4 .btn[aria-pressed=true]{background:var(--action);border-color:var(--action);color:#fff}.s4 .btn:disabled{opacity:.4;cursor:default}
.s4 .pair{display:flex;align-items:center;gap:8px;font-size:12px;padding:5px 10px;border:1px solid var(--line);border-radius:99px;color:var(--mut);white-space:nowrap;flex:none}
.s4 .pair i{width:8px;height:8px;border-radius:50%;background:var(--green);box-shadow:0 0 8px var(--green)}
.s4 .page{min-height:0;min-width:0;position:relative;overflow:auto}
.s4 .live{display:grid;gap:var(--gap);padding:var(--gap) var(--gut);height:100%}
.s4 .live.l-classica{grid-template-columns:minmax(440px,1.25fr) minmax(320px,1fr) minmax(300px,.9fr)}
.s4 .live.l-mappa{grid-template-columns:minmax(440px,1.1fr) minmax(400px,1.7fr) minmax(290px,.85fr)}
.s4 .live.l-telemetria{grid-template-columns:minmax(440px,1.15fr) minmax(340px,1.1fr) minmax(300px,1fr)}
.s4 .col{display:flex;flex-direction:column;gap:var(--gap);min-height:0;min-width:0;overflow-y:auto;scrollbar-width:thin;border-radius:var(--rp)}
.s4 .col.drop{outline:1px dashed var(--faint);outline-offset:2px}
.s4 .w{background:var(--panel);border:1px solid var(--line);border-radius:var(--rp);display:flex;flex-direction:column;min-width:0;overflow:hidden;position:relative}
.s4 .w.ins-before{box-shadow:0 -3px 0 0 var(--action)}.s4 .w.ins-after{box-shadow:0 3px 0 0 var(--action)}
.s4 .w.dragging{opacity:.4}
.s4 .hd{display:flex;align-items:center;gap:8px;padding:8px var(--pad);border-bottom:1px solid var(--line);min-height:38px;flex:none}
.s4.cmp .hd{min-height:32px;padding-block:5px}
.s4 .grip{width:14px;height:20px;opacity:0;cursor:grab;color:var(--faint);display:grid;place-items:center;transition:opacity .15s;border:0;background:transparent;padding:0;flex:none;margin-left:-4px}
.s4 .hd:hover .grip,.s4 .grip:focus-visible,.s4.grips .grip{opacity:1}
.s4 .hd .ic{width:16px;height:16px;color:var(--mut);flex:none}
.s4 .hd h2{margin:0;font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.s4 .hd .meta{margin-left:auto;font-size:11px;color:var(--faint);white-space:nowrap;display:flex;align-items:center;gap:6px;min-width:0}
.s4 .hd .open{width:26px;height:26px;border-radius:7px;border:0;background:transparent;color:var(--faint);display:grid;place-items:center;padding:0;flex:none}
.s4 .hd .open:hover{background:var(--hover);color:var(--strong)}
.s4 .bd{padding:var(--pad);display:flex;flex-direction:column;min-height:0;flex:1;position:relative}
.s4 .bd [data-ss-widget]{background:transparent!important;border:0!important;padding:0!important;border-radius:0!important}
.s4 .bd [data-ss-widget] > div:first-child:not([data-ss-body]),.s4 .bd [data-ss-widget] > div:first-child:not([data-ss-body]) > *{display:none!important}
.s4 .empty{flex:1;display:grid;place-content:center;text-align:center;gap:6px;color:var(--faint);font-size:12px;padding:16px;line-height:1.45}
.s4 .empty b{color:var(--tx);font-size:14px}
.s4 .chip{font-size:12px;font-weight:700;border:1px solid currentColor;border-radius:var(--rch);padding:1px 7px}
.s4 .editw{position:absolute;inset:0;border-radius:var(--rp);border:1.5px dashed var(--yellow);background:rgba(0,0,0,.42);display:flex;align-items:flex-end;justify-content:center;gap:6px;padding:10px;z-index:4}
.s4 .editw .btn{background:var(--panel);height:28px;font-size:12px}
.s4 .editbar{position:absolute;left:var(--gut);right:var(--gut);top:6px;z-index:20;background:var(--raised);border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:flex;flex-direction:column;gap:8px;box-shadow:0 18px 50px rgba(0,0,0,.5)}
.s4 .editbar .row2{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.s4 .editbar .lbl{font-size:12px;font-weight:700;color:var(--mut);margin-right:4px}
.s4 .editbar .btn{height:26px;padding:0 10px;font-size:12px;border-radius:13px}
.s4 .editbar .btn[aria-pressed=true]{background:rgba(250,204,21,.14);border-color:var(--yellow);color:var(--strong)}
.s4 .editbar p{margin:0;font-size:11px;color:var(--faint)}
/* classifica */
.s4 .thead,.s4 .row{display:grid;gap:0 5px;align-items:center}
.s4 .thead{font-size:11px;color:var(--faint);padding:0 6px 6px;border-bottom:1px solid var(--line);user-select:none;touch-action:none;flex:none}
.s4 .thead span{padding:3px 0;border-radius:4px;cursor:grab;white-space:nowrap}.s4 .thead span:hover{background:var(--hover);color:var(--tx)}
.s4 .thead span.moving{background:var(--action-soft);color:var(--strong);position:relative;z-index:2}
.s4 .rows{position:relative;flex:1;min-height:0}
.s4 .row{position:absolute;left:0;right:0;top:0;width:100%;padding:0 6px;font-size:13px;border-radius:8px;transition:transform .5s cubic-bezier(.3,.8,.3,1),background-color .15s;border:0;background:transparent;text-align:left}
.s4.cmp .row{font-size:12px}
.s4 .row:hover{background:var(--hover)}
.s4 .row.sel{background:var(--raised);box-shadow:inset 0 0 0 1px var(--line)}
.s4 .row.dnf{opacity:.55}
.s4 .c-pos{font-weight:700;text-align:center}
.s4 .tb{height:15px;border-radius:2px;display:block}
.s4 .c-drv{display:flex;align-items:baseline;gap:5px;min-width:0;white-space:nowrap;overflow:hidden}
.s4 .c-drv b{font-weight:700}.s4 .c-drv small{font-size:11px;color:var(--faint);overflow:hidden;text-overflow:ellipsis}
.s4 .ch{font-size:10px}.s4 .ch.up{color:var(--gain)}.s4 .ch.dn{color:var(--loss)}
.s4 .pitb{font-size:9px;font-weight:700;color:var(--bg);background:#fff;border-radius:4px;padding:0 4px}
.s4 .r{text-align:right}.s4 .c{text-align:center}
.s4 .sec{font-size:11px;font-weight:600;border-radius:4px;padding:2px 0;text-align:center}
.s4 .k1{color:var(--norm)}.s4 .k2{color:var(--pb)}.s4 .k3{color:var(--best)}
.s4 .sec.k2{background:rgba(52,211,153,.14)}.s4 .sec.k3{background:rgba(181,123,255,.16)}
.s4 .tyre{display:flex;align-items:center;justify-content:center;gap:4px;font-size:11px;color:var(--mut)}
.s4 .tyre i{width:16px;height:16px;border-radius:50%;border:2.5px solid;display:grid;place-items:center;font:normal 700 8px/1 ${FONT};color:#fff}
.s4 .small .row{font-size:11.5px}.s4 .small .sec{font-size:10.5px}.s4 .small .thead{font-size:10.5px}
/* mappa e grafici */
.s4 .mapbox{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;position:relative}
.s4 .legend{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:11px;color:var(--faint);margin-top:4px}
.s4 .legend i{display:inline-block;width:14px;height:3px;border-radius:2px;vertical-align:middle;margin-right:5px}
.s4 .feed{display:flex;flex-direction:column;gap:6px;overflow-y:auto;flex:1;min-height:0;scrollbar-width:thin}
.s4 .lst,.s4 [data-pc-radio]{overflow-y:auto;flex:1;min-height:0;scrollbar-width:thin}
.s4 .msg{display:grid;grid-template-columns:44px 1fr;gap:8px;font-size:12px;padding:7px 8px;border-radius:8px;background:var(--raised);border-left:3px solid var(--faint);line-height:1.35}
.s4.cmp .msg{padding:5px 8px}
.s4 .msg.y{border-left-color:var(--yellow)}.s4 .msg.g{border-left-color:var(--green)}.s4 .msg.i{border-left-color:var(--energy)}.s4 .msg.p{border-left-color:var(--brand)}.s4 .msg.v{border-left-color:var(--vsc)}
.s4 .msg .num{color:var(--faint);font-size:11px}
.s4 .msg.new{animation:s4in .4s ease-out}
@keyframes s4in{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.s4 .gauge{width:100%;flex:1;min-height:0}
.s4 .gauge .lbl{font:700 9px ${FONT};fill:var(--mut);letter-spacing:.5px}
.s4 .gauge .tk{font:600 8px ${MONO};fill:var(--faint)}
.s4 .fh{display:flex;align-items:center;gap:10px;margin-bottom:8px}
.s4 .fh .bar{width:5px;height:34px;border-radius:3px}
.s4 .fh b{font:italic 900 22px/1 ${FONT}}.s4 .fh small{display:block;font-size:12px;color:var(--mut)}
.s4 .fh .p{margin-left:auto;font:italic 900 26px/1 ${FONT}}
.s4 .trace{width:100%;flex:1;min-height:56px;background:var(--raised);border-radius:10px}
.s4 .duel{display:grid;grid-template-columns:1fr 1fr;gap:var(--gap);margin-top:8px}
.s4 .duel div{background:var(--raised);border-radius:10px;padding:7px 10px;font-size:12px;color:var(--mut)}
.s4 .duel b{display:block;font-size:15px;color:var(--strong)}
.s4 .duel em{font-style:normal;font-weight:700}.s4 .duel .gain{color:var(--gain)}.s4 .duel .loss{color:var(--loss)}
.s4 .stratsvg{width:100%;flex:1;min-height:0}
.s4 .ra{display:grid;grid-template-columns:28px 1fr;gap:8px;align-items:center;font-size:12px;padding:6px 0;border-top:1px solid var(--line)}
.s4 .ra:first-child{border-top:0}
.s4 .ra .play{width:28px;height:28px;border-radius:50%;border:1px solid var(--line);display:grid;place-items:center;background:transparent;padding:0}
.s4 .ra .play:hover,.s4 .ra .play[data-radio-play=playing]{background:var(--hover)}
.s4 .trow{display:flex;align-items:baseline;gap:6px;padding:4px 0;border-top:1px solid var(--line);font-size:12px}
.s4 .trow:first-child{border-top:0}
/* replay */
.s4 .replay{display:flex;align-items:center;gap:16px;height:66px;padding:0 var(--gut) 0 calc(var(--gut) + 4px);border-top:1px solid var(--line);background:var(--panel)}
.s4.cmp .replay{height:52px}
.s4 .pp{width:44px;height:44px;border-radius:50%;border:0;background:var(--action);display:grid;place-items:center;color:#fff;flex:none;padding:0}
.s4.cmp .pp{width:36px;height:36px}
.s4 .tl{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
.s4 .tlh{display:flex;align-items:center;gap:10px;font-size:12px}
.s4 .tlh b{color:var(--energy);font-weight:700}
.s4 .tlh .ctl{margin-left:auto}
.s4 .track{position:relative;height:18px;cursor:pointer;touch-action:none}
.s4 .track .bgl{position:absolute;left:0;right:0;top:7px;height:5px;border-radius:3px;background:var(--hover)}
.s4 .track .fg{position:absolute;left:0;top:7px;height:5px;width:100%;border-radius:3px;background:var(--action);transform-origin:left}
.s4 .track .knob{position:absolute;top:2px;left:0;width:15px;height:15px;margin-left:-7.5px;border-radius:50%;background:#fff;border:3px solid var(--action);pointer-events:none}
.s4 .track .fp{position:absolute;top:7px;height:5px;border-radius:2px;opacity:.85;pointer-events:none}
.s4 .track .mk{position:absolute;top:3px;width:11px;height:11px;margin-left:-5.5px;border-radius:50%;border:2px solid var(--panel);padding:0}
.s4 .track .mk:hover{transform:scale(1.35)}
.s4 .spd{display:flex;align-items:center;gap:6px}
.s4 .spd button{min-width:40px;height:30px;border:0;border-radius:7px;background:var(--hover);font-size:13px;font-weight:700;color:var(--mut)}
.s4 .spd button[aria-pressed=true]{background:var(--action);color:#fff}
.s4 .vsep{width:1px;height:28px;background:var(--line)}
/* analisi */
.s4 .ana{padding:var(--gap) var(--gut);display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:var(--gap);align-content:start;grid-auto-rows:max-content}
.s4 .ana .w{display:block}.s4 .ana .bd{display:block}.s4 .s6{grid-column:span 6}.s4 .s3{grid-column:span 3}.s4 .s2{grid-column:span 2}
.s4 .chart{width:100%;height:auto;display:block}
.s4 .chart text{font-family:${FONT}}
.s4 .tabs{display:flex;gap:2px;margin-left:auto}
.s4 .tabs button{background:transparent;border:1px solid transparent;border-radius:7px;padding:3px 10px;font-size:12px;font-weight:600;color:var(--mut)}
.s4 .tabs button[aria-pressed=true]{border-color:var(--line);background:var(--hover);color:var(--strong)}
.s4 .lg{display:grid;gap:7px;font-size:12px;align-content:center}
.s4 .lg div{display:grid;grid-template-columns:10px 1fr auto;gap:8px;align-items:center;color:var(--mut)}.s4 .lg i{width:10px;height:10px;border-radius:50%}
.s4 .donut{display:grid;grid-template-columns:180px 1fr;gap:14px;align-items:center}
.s4 .note{font-size:11px;color:var(--faint);margin-top:6px;line-height:1.45}
/* calendario */
.s4 .cal{display:grid;grid-template-columns:minmax(0,1fr) 340px;grid-template-rows:minmax(0,1fr) auto;gap:var(--gap);padding:var(--gap) var(--gut);height:100%}
.s4 .globe{grid-row:1;position:relative;border:1px solid var(--line);border-radius:var(--rp);overflow:hidden;min-height:0}
.s4 .ginfo{grid-row:1}
.s4 .ginfo .big{font:italic 900 30px/1.05 ${FONT};margin:4px 0 10px}
.s4 .kv{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;font-size:13px}.s4 .kv span{color:var(--faint)}
.s4 .rounds{grid-column:1/-1;display:flex;gap:var(--gap);overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}
.s4 .rc{flex:none;width:168px;text-align:left;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:9px 11px}
.s4 .rc:hover{background:var(--hover)}.s4 .rc[aria-pressed=true]{border-color:#fff}
.s4 .rc small{display:flex;gap:6px;font-size:10px;color:var(--faint);font-weight:700}
.s4 .rc b{display:block;font-size:15px;margin:3px 0 1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.s4 .rc span{font-size:12px;color:var(--mut)}
.s4 .st{border-radius:4px;padding:0 5px;border:1px solid}.s4 .st.done{color:var(--green)}.s4 .st.next{color:var(--energy)}.s4 .st.sprint{color:var(--vsc)}.s4 .st.live{color:var(--brand)}
/* pannello grande e giro guidato */
.s4 .bigv{position:fixed;inset:0;z-index:40;background:rgba(3,4,7,.84);display:flex;flex-direction:column;gap:10px;padding:3vh 4vw}
.s4 .bigv > .w{flex:1;min-height:0}
.s4 .tour{position:fixed;inset:0;z-index:50;pointer-events:none}
.s4 .tour .spot{position:fixed;border-radius:12px;box-shadow:0 0 0 9999px rgba(3,4,7,.72);transition:transform .3s,opacity .3s;pointer-events:none;outline:2px solid var(--action)}
.s4 .tour .tip{position:fixed;width:340px;background:var(--raised);border:1px solid var(--line);border-radius:14px;padding:16px;pointer-events:auto;box-shadow:0 18px 50px rgba(0,0,0,.5)}
.s4 .tip h3{margin:0 0 6px;font-size:16px}.s4 .tip p{margin:0 0 14px;font-size:13px;color:var(--mut);line-height:1.45}
.s4 .tip .nav2{display:flex;align-items:center;gap:8px}.s4 .tip .cnt{font-size:12px;color:var(--faint);margin-right:auto}
.s4 .tip .x{position:absolute;top:8px;right:8px;width:28px;height:28px;border:0;background:transparent;color:var(--faint);border-radius:50%}
.s4 footer{display:flex;align-items:center;justify-content:space-between;padding:0 var(--gut);font-size:11px;color:var(--faint);border-top:1px solid var(--line);gap:12px;white-space:nowrap;overflow:hidden}
.s4 footer span{overflow:hidden;text-overflow:ellipsis}
.s4 .sess{flex:0 1 auto;min-width:120px}
@media (max-width:1600px){.s4 .wnm{display:none}}
@media (max-width:1360px){.s4 .wxh{display:none}}
@media (max-width:1500px){.s4 .wsm{display:none}.s4 .seg button{padding:5px 8px}}
@media (max-width:1180px){.s4{position:absolute;min-height:100%;grid-template-rows:auto auto auto auto;overflow:visible}.s4 .top{flex-wrap:wrap;padding-block:8px}.s4 .page{overflow:visible}.s4 .live{grid-template-columns:minmax(0,1fr)!important;height:auto}.s4 .col{overflow:visible}.s4 .rows{height:640px;flex:none}.s4 .col .w{min-height:280px}.s4 .ana .w{grid-column:span 6}.s4 .cal{grid-template-columns:minmax(0,1fr);height:auto}.s4 .globe{height:420px}}
@media (prefers-reduced-motion:reduce){.s4 *{transition:none!important;animation:none!important}}
`;

module.exports = { PC_CSS, FONT, MONO };
