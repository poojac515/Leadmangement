<?php
namespace App\Controllers\Api;
class Dashboard extends BaseApiController
{
    public function index(){$db=db_connect();$b=$this->leadQuery();$rows=$b->get()->getResultArray();$counts=[];foreach($rows as $r)$counts[$r['status']]=($counts[$r['status']]??0)+1;$q=$this->leadQuery();$upcoming=$db->table('lead_updates u')->select('l.id,l.name,l.company,l.country_code,l.phone,l.status,MIN(u.next_interaction_date) AS next')->join('leads l','l.id=u.lead_id')->where('u.next_interaction_date IS NOT NULL',null,false)->where('u.next_interaction_date >=',date('Y-m-d'));if(!$this->admin()&&!$this->can('leads_view_all'))$upcoming->where('l.created_by',$this->user()['id']);$upcomingRows=$upcoming->groupBy('l.id,l.name,l.company,l.country_code,l.phone,l.status')->orderBy('next','ASC')->limit(5)->get()->getResultArray();return $this->respond(['total'=>count($rows),'by_status'=>$counts,'upcoming_followups'=>$upcomingRows,'recent'=>$q->orderBy('l.created_at','DESC')->limit(5)->get()->getResultArray()]);}
}
