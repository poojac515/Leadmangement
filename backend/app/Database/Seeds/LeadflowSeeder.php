<?php
namespace App\Database\Seeds;
use CodeIgniter\Database\Seeder;
class LeadflowSeeder extends Seeder
{
    public function run(){$now=date('Y-m-d H:i:s');$this->db->table('users')->insertBatch([['name'=>'Olivia Rhye','email'=>'admin@leadflow.local','password_hash'=>password_hash('Admin123!',PASSWORD_DEFAULT),'role'=>'Admin','is_active'=>1,'created_at'=>$now,'updated_at'=>$now],['name'=>'Phoenix Baker','email'=>'user@leadflow.local','password_hash'=>password_hash('User12345!',PASSWORD_DEFAULT),'role'=>'User','is_active'=>1,'created_at'=>$now,'updated_at'=>$now]]);$u=$this->db->table('users')->where('email','admin@leadflow.local')->get()->getRowArray();$this->db->table('leads')->insertBatch([['name'=>'Phoenix Baker','country_code'=>'+44','phone'=>'07700900123','email'=>'phoenix@example.com','company'=>'Brightside','source'=>'Referral','status'=>'Contacted','created_by'=>$u['id']],['name'=>'Lana Steiner','country_code'=>'+91','phone'=>'9876543210','email'=>'lana@example.com','company'=>'Stack Labs','source'=>'LinkedIn','status'=>'New','created_by'=>$u['id']]]);}
}
