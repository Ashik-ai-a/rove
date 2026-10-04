import {useState} from 'react';
import {QrCode,Send,ReceiptText,ChevronRight,Flag,CalendarDays,FileText,Building2,ShieldCheck,SlidersHorizontal,Plane,Smartphone,Landmark,CreditCard,ArrowUpRight} from 'lucide-react';
import {KIND_EMOJI} from './brand.js';
import {money} from './savings.js';
import './services.css';

export function QuickActions({onOpen}) {
  return <section className="quick-actions" aria-label="Quick actions"><div className="quick-actions-title"><span className="eyebrow">EVERYDAY, SIMPLER</span><button className="text-button" onClick={()=>onOpen('services')}>All services<ChevronRight size={15}/></button></div><div className="quick-actions-grid">{[['scan',QrCode,'Scan QR','Preview only'],['send',Send,'Send money','Simulation'],['bill-calendar',ReceiptText,'Bills','Plan, not pay']].map(([id,Icon,label,hint])=><button key={id} onClick={()=>onOpen(id)}><span><Icon size={23}/></span><strong>{label}</strong><small>{hint}</small></button>)}</div></section>;
}

export function GoalScroller({state,onGoal,onNew,onAll}) {
  return <section className="goal-scroller"><div className="section-heading"><h2>Your next good things</h2><button className="text-button" onClick={onAll}>View all<ChevronRight size={15}/></button></div><div className="goal-scroll-track" tabIndex={0} role="region" aria-label="Your goals"><div className="goal-scroll-items">{state.goals.map(goal=><button key={goal.id} onClick={()=>onGoal(goal.id)}><span aria-hidden="true">{goal.emoji||KIND_EMOJI[goal.kind]}</span><strong>{goal.name}</strong><small>{Math.min(100,Math.floor(goal.saved/goal.target*100))}% funded</small><span className="goal-scroll-line"><i style={{width:`${Math.min(100,goal.saved/goal.target*100)}%`}}/></span></button>)}<button className="goal-scroll-add" onClick={onNew}><Flag size={23}/><strong>Something new</strong><small>Create a goal</small></button></div></div></section>;
}

export function DailySummary({state,onActivity,onBills}) {
  const tx=state.transactions.filter(t=>t.date===state.demoDate&&t.type==='saving'&&t.status==='settled'&&t.saved>0);
  const total=tx.reduce((sum,t)=>sum+t.saved,0);
  const bills=(state.moneyPlan?.commitments||[]).filter(b=>b.dueDate>=state.demoDate).sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
  const overdue=(state.moneyPlan?.commitments||[]).filter(b=>b.dueDate<state.demoDate);
  return <section className="daily-summary"><div><p className="eyebrow">TODAY IN YOUR DEMO</p><strong>{money(total)} set aside</strong><p>{tx.length} recorded {tx.length===1?'contribution':'contributions'}. No comparison to an incomplete month.</p><button className="text-button" onClick={onActivity}>See activity<ArrowUpRight size={15}/></button></div><div><p className="eyebrow">YOUR BILL NOTES</p><strong>{overdue.length?`${overdue.length} overdue ${overdue.length===1?'entry':'entries'}`:bills.length?bills[0].name:'Nothing added yet'}</strong><p>{overdue.length?'Entered as unpaid. Check your bank before updating your plan.':bills.length?`${money(bills[0].amount)} · due ${bills[0].dueDate}`:'Add upcoming commitments in your money plan.'}</p><button className="text-button" onClick={onBills}>Open bill calendar<ArrowUpRight size={15}/></button></div></section>;
}

export function ServiceDirectory({onOpen}) {
  const [tab,setTab]=useState('Pay');
  const groups={
    Pay:[['scan',QrCode,'Scan a UPI QR','Local camera, image or pasted QR preview','Demo'],['send',Send,'Send money','Review a fictional transfer and optional saving','Demo'],['connections',Building2,'Bank & UPI connections','Public IFSC lookup and separate sample setup','Public data / demo']],
    Bills:[['bill-calendar',CalendarDays,'Bill calendar','Your own entries, due dates and overdue notes','Local tool'],['money-plan',ReceiptText,'Add a commitment','Plan a bill without claiming to pay it','Local tool']],
    Save:[['goals',Flag,'My goals','Your own targets, covers and progress','Local demo'],['rules',SlidersHorizontal,'Saving rules','Caps, buffer, pause and destination','Local demo'],['schedule',CalendarDays,'Scheduled saving','Review and run a demo contribution','Demo'],['emergency-calculator',ShieldCheck,'Emergency cash target','Your essentials and chosen coverage months','Calculator']],
    Plan:[['money-plan',ReceiptText,'Money plan','Available inputs minus bills, essentials and cushion','Local tool'],['statements',FileText,'Statement insights','Private CSV import and category analysis','Local tool'],['monthly-recap',Flag,'Monthly recap','Download a private, clearly labelled demo image','Local tool'],['goals',Plane,'Travel budget reference','Open a travel goal for dated currency conversion','Public data']],
  };
  const unavailable={Pay:[['Receive money or issue a UPI ID','Requires an approved UPI participation and bank arrangement.']],Bills:[['Mobile / DTH recharge, utilities and FASTag','Needs approved biller/provider integrations and payment handling.']],Save:[['Bank deposits, mutual funds, stocks and digital gold','Not offered. Product, custody, risk and intermediary arrangements differ.']],Plan:[['Credit cards, loans, insurance and travel booking','Not offered. Requires named providers, eligibility, disclosures and servicing.']]};
  return <section className="service-directory"><p className="muted">A useful service has a clear job. Public lookups are real; payments and account connections remain simulations.</p><div className="segmented" role="group" aria-label="Service categories">{Object.keys(groups).map(t=><button key={t} className={t===tab?'active':''} aria-pressed={t===tab} onClick={()=>setTab(t)}>{t}</button>)}</div><div className="service-list">{groups[tab].map(([id,Icon,title,description,status])=><button key={title} onClick={()=>onOpen(id)}><Icon size={22}/><span><strong>{title}</strong><small>{description}</small><em>{status}</em></span><ChevronRight size={17}/></button>)}</div><div className="service-unavailable"><p className="eyebrow">NOT AVAILABLE IN ROVE</p>{unavailable[tab].map(([title,description])=><div key={title}><strong>{title}</strong><p>{description}</p></div>)}</div><p className="caption">No partnership or launch date is implied. An educational disclaimer does not turn a demo into a regulated financial service.</p></section>;
}
