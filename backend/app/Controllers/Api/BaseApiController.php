<?php
namespace App\Controllers\Api;
use CodeIgniter\RESTful\ResourceController;
abstract class BaseApiController extends ResourceController
{
    protected $format='json';
    protected function user():array{return service('request')->user;}
    protected function admin():bool{return $this->user()['role']==='Admin';}
    protected function can(string $permission):bool{return $this->admin()||in_array($permission,$this->permissions(),true);}
    protected function permissions():array
    {
        $u=$this->user();if(isset($u['permissions'])&&is_array($u['permissions']))return $u['permissions'];
        $r=db_connect()->table('roles')->where('name',$u['role'])->get()->getRowArray();$p=json_decode($r['permissions']??'[]',true);return is_array($p)?$p:[];
    }
    protected function error(string $message,int $status=422,array $errors=[]){return $this->respond(['message'=>$message,'errors'=>$errors],$status);}
    protected function leadQuery(?string $allPermission=null){$b=db_connect()->table('leads l')->select("l.*, u.name AS creator, (SELECT MIN(f.next_interaction_date) FROM lead_updates f WHERE f.lead_id=l.id AND f.next_interaction_date >= CURRENT_DATE) AS next",false)->join('users u','u.id=l.created_by');if(!$this->admin()&&!$this->can('leads_view_all')&&(!$allPermission||!$this->can($allPermission)))$b->where('l.created_by',$this->user()['id']);return $b;}
    protected function accessibleLead(int $id,?string $allPermission=null):?array{if($allPermission===null){$method=strtoupper($this->request->getMethod());$allPermission=$method==='DELETE'?'leads_delete_all':(in_array($method,['POST','PUT','PATCH'],true)?'leads_edit_all':null);}return $this->leadQuery($allPermission)->where('l.id',$id)->get()->getRowArray()?:null;}
}
