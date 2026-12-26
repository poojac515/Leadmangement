<?php
use CodeIgniter\Router\RouteCollection;
/** @var RouteCollection $routes */
$routes->setDefaultNamespace('App\\Controllers');
$routes->setDefaultController('Home');
$routes->setDefaultMethod('index');
$routes->setTranslateURIDashes(false);
$routes->set404Override();
$routes->setAutoRoute(false);
$routes->group('api', ['namespace' => 'App\\Controllers\\Api'], static function ($routes) {
    $routes->post('auth/login', 'Auth::login');
    $routes->get('auth/me', 'Auth::me', ['filter' => 'auth']);
    $routes->get('leads', 'Leads::index', ['filter' => ['auth','permission:leads_view|leads_view_all']]);
    $routes->post('leads', 'Leads::create', ['filter' => ['auth','permission:leads_create']]);
    $routes->get('leads/(:num)', 'Leads::show/$1', ['filter' => ['auth','permission:leads_view|leads_view_all']]);
    $routes->put('leads/(:num)', 'Leads::update/$1', ['filter' => ['auth','permission:leads_edit|leads_edit_all']]);
    $routes->delete('leads/(:num)', 'Leads::delete/$1', ['filter' => ['auth','permission:leads_delete|leads_delete_all']]);
    $routes->get('leads/(:num)/updates', 'LeadUpdates::index/$1', ['filter' => ['auth','permission:leads_view|leads_view_all']]);
    $routes->post('leads/(:num)/updates', 'LeadUpdates::create/$1', ['filter' => ['auth','permission:leads_edit|leads_edit_all']]);
    $routes->get('dashboard', 'Dashboard::index', ['filter' => ['auth','permission:leads_view|leads_view_all']]);
    $routes->get('users', 'Users::index', ['filter' => ['auth','permission:users_manage']]);
    $routes->post('users', 'Users::create', ['filter' => ['auth','permission:users_manage']]);
    $routes->put('users/(:num)', 'Users::update/$1', ['filter' => ['auth','permission:users_manage']]);
    $routes->delete('users/(:num)', 'Users::delete/$1', ['filter' => ['auth','permission:users_manage']]);
    $routes->get('roles', 'Roles::index', ['filter' => ['auth','permission:roles_manage|users_manage']]);
    $routes->post('roles', 'Roles::create', ['filter' => ['auth','permission:roles_manage']]);
    $routes->put('roles/(:num)', 'Roles::update/$1', ['filter' => ['auth','permission:roles_manage']]);
    $routes->delete('roles/(:num)', 'Roles::delete/$1', ['filter' => ['auth','permission:roles_manage']]);
    $routes->post('leads/import', 'LeadImport::create', ['filter' => ['auth','permission:leads_import']]);
    $routes->get('leads/export', 'LeadImport::export', ['filter' => ['auth','permission:leads_export']]);
});
