<?php
namespace App\Controllers\Api;
use App\Models\UserModel;
use App\Models\ApiTokenModel;
class Auth extends BaseApiController
{
    public function login(){ $d=$this->request->getJSON(true)??[];$u=(new UserModel())->where('email',strtolower(trim($d['email']??'')))->first();if(!$u||!$u['is_active']||!password_verify($d['password']??'',$u['password_hash']))return $this->error('Email or password is incorrect.',401);$plain=bin2hex(random_bytes(32));(new ApiTokenModel())->insert(['user_id'=>$u['id'],'token_hash'=>hash('sha256',$plain),'expires_at'=>date('Y-m-d H:i:s',time()+604800)]);return $this->respond(['token'=>$plain,'user'=>$this->safeUser($u)]); }
    public function me(){$u=$this->safeUser($this->user());return $this->respond(['user'=>$u]);}
    private function safeUser(array $u):array{unset($u['password_hash']);$r=db_connect()->table('roles')->where('name',$u['role'])->get()->getRowArray();$p=json_decode($r['permissions']??'[]',true);$u['permissions']=is_array($p)?$p:[];return $u;}
}
