<?php
namespace App\Models;
use CodeIgniter\Model;
class LeadModel extends Model
{ protected $table='leads';protected $primaryKey='id';protected $returnType='array';protected $allowedFields=['name','country_code','phone','email','company','source','status','created_by'];protected $useTimestamps=true; }
