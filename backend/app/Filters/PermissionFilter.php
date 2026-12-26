<?php
namespace App\Filters;
use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
class PermissionFilter implements FilterInterface
{
    public function before(RequestInterface $request,$arguments=null)
    {
        $user=service('request')->user??null;if(!$user)return service('response')->setStatusCode(401)->setJSON(['message'=>'Authentication required.']);
        if(($user['role']??'')==='Admin')return null;
        $permissions=$user['permissions']??[];foreach(($arguments??[]) as $group){foreach(explode('|',$group) as $permission)if(in_array($permission,$permissions,true))return null;}
        return service('response')->setStatusCode(403)->setJSON(['message'=>'Your role does not have permission to perform this action.']);
    }
    public function after(RequestInterface $request,ResponseInterface $response,$arguments=null){}
}
