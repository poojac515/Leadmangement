<?php
namespace App\Filters;
use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
class CorsFilter implements FilterInterface
{
    public function before(RequestInterface $request,$arguments=null)
    {
        if(strtoupper($request->getMethod())==='OPTIONS')return service('response')->setStatusCode(204)->setHeader('Access-Control-Allow-Origin','http://localhost:5173')->setHeader('Access-Control-Allow-Headers','Authorization, Content-Type, Accept')->setHeader('Access-Control-Allow-Methods','GET, POST, PUT, DELETE, OPTIONS');
    }
    public function after(RequestInterface $request,ResponseInterface $response,$arguments=null)
    { $response->setHeader('Access-Control-Allow-Origin','http://localhost:5173')->setHeader('Access-Control-Allow-Headers','Authorization, Content-Type, Accept')->setHeader('Access-Control-Allow-Methods','GET, POST, PUT, DELETE, OPTIONS'); }
}
