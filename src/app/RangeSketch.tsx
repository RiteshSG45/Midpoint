"use client";
import {useEffect, useState} from "react";
import {card} from "../lib/card";
const pointers=["Low","Mid","High"] as const;
type Pin=typeof pointers[number];
export type Sketch=Record<Pin,number|null>;
const empty:Sketch={Low:null,Mid:null,High:null};
export function RangeSketch({disabled,room,onRecord,onChange}:{disabled:boolean;room:boolean;onRecord:(row:string[])=>void;onChange?:(sketch:Sketch)=>void}){
 const [history,setHistory]=useState<Sketch[]>([empty]),[pin,setPin]=useState<Pin>("Low"),[notice,setNotice]=useState("");
 const current=history[history.length-1];
 useEffect(()=>{onChange?.(current)},[current,onChange]);
 function place(i:number){if(current[pin]!==i)setHistory(h=>[...h.slice(-63),{...current,[pin]:i}]);setNotice("");}
 function record(){const {Low,Mid,High}=current;if(Low===null||Mid===null||High===null||!room)return;onRecord([String(Low),String(High),String(Mid),String(card.array[Mid])]);setNotice("Comparison added to your notebook.");}
 return <div className="scratchpad"><div className="pad-controls"><fieldset disabled={disabled}><legend>Place a pointer</legend>{pointers.map(p=><button key={p} aria-pressed={pin===p} onClick={()=>{setPin(p);setNotice("")}}>{p}<b>{current[p]??"–"}</b></button>)}</fieldset><button className="undo-pin" disabled={disabled||history.length<2} onClick={()=>{setHistory(h=>h.slice(0,-1));setNotice("")}}>↶ Undo</button></div>
 <p className="pad-help">Choose an index for <strong>{pin.toLowerCase()}</strong>. Sketching uses no turns.</p>
 <div className="pin-array">{card.array.map((v,i)=>{const tags=pointers.filter(p=>current[p]===i);return <button key={i} disabled={disabled} aria-label={"Place "+pin.toLowerCase()+" at index "+i+", value "+v} aria-pressed={current[pin]===i} data-inside={current.Low!==null&&current.High!==null&&i>=current.Low&&i<=current.High} onClick={()=>place(i)}><strong>{v}</strong><small>{i}</small><span aria-hidden="true">{tags.map(p=>p[0]).join("·")}</span></button>})}</div>
 <div className="record-row"><button disabled={disabled||!room||pointers.some(p=>current[p]===null)} onClick={record}>＋ Add to notebook</button><small role="status">{notice||(!room?"Notebook is full.":"")}</small></div></div>
}
