"""Apply to the output of the previous two bundle patches. Requires exact anchors."""
import sys
from pathlib import Path

src = Path(sys.argv[1]); dst = Path(sys.argv[2])
s = src.read_bytes().decode('utf-8')
pairs = [
 ('[D,V]=_.useState(!1),K=async $=>', '[D,V]=_.useState(!1),[npCode,npSetCode]=_.useState(""),K=async $=>'),
 ('accountType:o,inviteToken:a||void 0', 'accountType:o,inviteToken:a||void 0,promoCode:npCode.trim()||void 0'),
 ('j(oe.error||"Could not create the account.");return}t({name:M,email:O,goal:F,accountType:oe.user&&oe.user.accountType||o})', 'j((document.documentElement.lang==="ar"?oe.promoError?.ar:oe.promoError?.en)||oe.error||"Could not create the account.");return}t({name:M,email:O,goal:F,accountType:oe.user&&oe.user.accountType||o});if(oe.promo)document.dispatchEvent(new CustomEvent("np:promo-applied",{detail:oe.promo}))'),
 ('o!=="coach"&&y.jsxs("div",{children:[y.jsx("label",{className:', 'y.jsxs("div",{children:[y.jsx("label",{htmlFor:"np-promo-signup-input",className:"block text-xs font-semibold mb-1.5",children:document.documentElement.lang==="ar"?"كود الدعوة (اختياري)":"Promo code (optional)"}),y.jsx("input",{id:"np-promo-signup-input",name:"promoCode",type:"text",dir:"ltr",autoComplete:"off",maxLength:40,value:npCode,onChange:$=>npSetCode($.target.value),className:"w-full box-border px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 bg-slate-50 text-slate-900"})]}),o!=="coach"&&y.jsxs("div",{children:[y.jsx("label",{className:'),
 ('_.useEffect(()=>{i&&fetch("api/coach-billing",{credentials:"same-origin"}).then(le=>le.json()).then(le=>{le&&le.success&&C(le.billing)}).catch(()=>{})},[i])', '_.useEffect(()=>{let npAlive=true;const npLoad=()=>fetch(i?"api/coach-billing":"api/subscription-billing",{credentials:"same-origin",cache:"no-store"}).then(le=>le.json()).then(le=>{if(npAlive)C(le?.success?le.billing:null)}).catch(()=>{if(npAlive)C(null)});npLoad();document.addEventListener("np:billing-change",npLoad);return()=>{npAlive=false;document.removeEventListener("np:billing-change",npLoad)}},[i,e.id,e.paymentStatus])'),
 ('O=1e3*60*60*24,M=new Date(e.createdAt||new Date),Z=new Date,q=7,oe=(Z.getTime()-M.getTime())/O,ee=Math.max(0,Math.round((q-oe)*10)/10),Ae=oe>=q||e.trialExpired;', 'O=86400000,ee=E?Math.max(0,Math.ceil((Date.parse(E.trialEndsAtIso)-Date.now())/O)):null,Ae=!!E&&!E.active;'),
 ('E.onTrial?y.jsx("span",{children:`Your coach trial is active until ${String(E.trialEndsAt).slice(0,10)}.`})', 'E.onTrial?y.jsx("span",{children:document.documentElement.lang==="ar"?`متبقي ${ee} أيام من فترتك التجريبية (حتى ${String(E.trialEndsAt).slice(0,10)}).`:`Free trial: ${ee} days left (through ${String(E.trialEndsAt).slice(0,10)}).`})'),
 (':Ae?y.jsx("span",{className:"text-red-500 font-bold",children:"Your evaluation period has concluded."}):y.jsxs("span",{children:["Your profile remains under a complimentary trial. You have ",y.jsxs("strong",{className:"font-extrabold text-emerald-555 dark:text-emerald-400",children:[ee," days"]})," remaining to evaluate all automated tracking systems."]})', ':!E||!Number.isFinite(ee)?y.jsx("span",{children:document.documentElement.lang==="ar"?"فترة الاشتراك غير متاحة الآن.":"Subscription dates are unavailable right now."}):E.paidActive?y.jsx("span",{children:document.documentElement.lang==="ar"?`الاشتراك مدفوع حتى ${String(E.paidUntil).slice(0,10)}.`:`Subscription paid through ${String(E.paidUntil).slice(0,10)}.`}):Ae?y.jsx("span",{className:"text-red-500 font-bold",children:"Your evaluation period has concluded."}):y.jsx("span",{className:"font-semibold",children:document.documentElement.lang==="ar"?`متبقي ${ee} أيام من فترتك التجريبية (حتى ${String(E.trialEndsAt).slice(0,10)}).`:`Free trial: ${ee} days left (through ${String(E.trialEndsAt).slice(0,10)}).`})'),
 # The live subscription gate already reads the server for individual accounts; do not also use a stale local gate.
 ('Xe=M?Ge:ye?ge(ye):!1,', 'Xe=M?Ge:!1,'),
]
for a,b in pairs:
    n=s.count(a)
    if n!=1:
        raise SystemExit(f'Expected exactly one match, got {n}: {a[:110]}')
    s=s.replace(a,b,1)
dst.write_bytes(s.encode('utf-8'))
