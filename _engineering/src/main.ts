import { Component, HostListener, signal, computed } from '@angular/core'
import { bootstrapApplication } from '@angular/platform-browser'
import MiniSearch from 'minisearch'
import { docs, dataset, weeks } from './generated'

const index = new MiniSearch({ fields:['title','topic','summary','body'] })
index.addAll(docs)
const route=()=>location.hash.slice(1)||'start'
@Component({selector:'app-root',templateUrl:'./app.html'})
class Portfolio {
  nav=[['start','Start'],['projekte','Projekte'],['wissen','Wissen'],['radar','Tech Radar']]
  docs=docs
  weeks=weeks
  page=signal(route())
  doc=computed(()=>docs.find(d=>d.id===this.page()))
  section=computed(()=>this.doc()?.section.toLowerCase().replace(/^projekt$/,'projekte')??this.page())
  query=signal('')
  results=computed(()=>this.query().trim()?index.search(this.query(),{prefix:true,boost:{title:3},combineWith:'AND'}).map(r=>docs.find(d=>d.id===r.id)!):docs)
  notes=['retrieval','mandanten','tracing'].map(id=>docs.find(d=>d.id===id)!)
  articles=computed(()=>this.page()==='wissen'?this.notes:docs.filter(d=>d.section==='Radar'))
  saved=signal(true)
  done=signal(weeks.map((_,i)=>{try{return localStorage.getItem('lab-week-'+i)==='yes'}catch{this.saved.set(false);return false}}))
  count=computed(()=>this.done().filter(Boolean).length)
  cost=signal(8)
  expanded=signal(false)
  releases=signal<{name:string,url:string,version:string}[]>([])
  busy=signal(false)
  constructor(){this.title()}
  title(){ document.title=(this.doc()?.title??this.nav.find(n=>n[0]===this.page())?.[1]??'Suche')+' · Max Engineering' }
  @HostListener('window:hashchange')
  navigate(){this.page.set(route());this.title();window.scrollTo(0,0);if(this.page()==='suche')setTimeout(()=>document.querySelector('input')?.focus())}
  @HostListener('window:keydown',['$event'])
  shortcut(e:KeyboardEvent){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();location.hash='suche'}else if(e.key==='Escape'&&this.page()==='suche')location.hash='start'}
  toggle(i:number){this.done.update(ds=>ds.map((x,j)=>j===i?!x:x));try{localStorage.setItem('lab-week-'+i,this.done()[i]?'yes':'no')}catch{this.saved.set(false)}}
  download(){
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(dataset,null,2)],{type:'application/json'}))
    a.download='rag-support.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  async refresh(){
    this.busy.set(true)
    this.releases.set(await Promise.all(['spring-projects/spring-ai','pgvector/pgvector','n8n-io/n8n','ollama/ollama'].map(async name=>{
      const url='https://github.com/'+name+'/releases'
      try{
        const r=await fetch('https://api.github.com/repos/'+name+'/releases/latest',{signal:AbortSignal.timeout(9000),credentials:'omit'})
        if(!r.ok)throw Error()
        const data=await r.json()
        return {name,url:url+'/tag/'+encodeURIComponent(data.tag_name),version:data.tag_name+' · '+data.published_at.slice(0,10)}
      }catch{return {name,url,version:'Abruf fehlgeschlagen · direkt öffnen'}}
    })))
    this.busy.set(false)
  }
}
bootstrapApplication(Portfolio).catch(console.error)
