<?php
namespace Config;
use CodeIgniter\Config\Filters as BaseFilters;
use CodeIgniter\Filters\CSRF;
use CodeIgniter\Filters\DebugToolbar;
use CodeIgniter\Filters\Honeypot;
use CodeIgniter\Filters\InvalidChars;
use CodeIgniter\Filters\PageCache;
use CodeIgniter\Filters\PerformanceMetrics;
use CodeIgniter\Filters\SecureHeaders;
class Filters extends BaseFilters
{
    public array $aliases = ['csrf'=>CSRF::class,'toolbar'=>DebugToolbar::class,'honeypot'=>Honeypot::class,'invalidchars'=>InvalidChars::class,'secureheaders'=>SecureHeaders::class,'pagecache'=>PageCache::class,'performance'=>PerformanceMetrics::class,'auth'=>\App\Filters\AuthFilter::class,'cors'=>\App\Filters\CorsFilter::class,'permission'=>\App\Filters\PermissionFilter::class];
    public array $globals = ['before'=>['cors'],'after'=>['toolbar']];
    public array $methods = [];
    public array $filters = [];
}
