<?php
namespace App\Filters;
use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use App\Models\ApiTokenModel;
use App\Models\UserModel;
class AuthFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $header=$request->getHeaderLine('Authorization');
        if(!preg_match('/^Bearer\s+(.+)$/i',$header,$m))return service('response')->setStatusCode(401)->setJSON(['message'=>'Authentication required.']);
        $token=(new ApiTokenModel())->where('token_hash',hash('sha256',$m[1]))->where('expires_at >',date('Y-m-d H:i:s'))->first();
        if(!$token)return service('response')->setStatusCode(401)->setJSON(['message'=>'Session expired. Please sign in again.']);
        $user=(new UserModel())->find($token['user_id']);
        if(!$user||!$user['is_active'])return service('response')->setStatusCode(401)->setJSON(['message'=>'This account is inactive.']);
        $role=db_connect()->table('roles')->where('name',$user['role'])->where('is_active',1)->get()->getRowArray();if(!$role)return service('response')->setStatusCode(403)->setJSON(['message'=>'This account role is inactive.']);$permissions=json_decode($role['permissions']??'[]',true);$user['permissions']=is_array($permissions)?$permissions:[];
        service('request')->user=$user;
    }
    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null) {}
}
