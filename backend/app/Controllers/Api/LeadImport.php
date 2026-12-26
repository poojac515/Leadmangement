<?php
namespace App\Controllers\Api;
use App\Models\LeadModel;
class LeadImport extends BaseApiController
{
    private array $statuses=['New','Contacted','Interested','Follow-up','Converted','Not Interested'];
    private function adminOnly(){$permission=strtoupper($this->request->getMethod())==='POST'?'leads_import':'leads_export';if(!$this->can($permission))return $this->error('Permission required: '.$permission,403);return null;}
    public function create()
    {
        if ($e = $this->adminOnly()) return $e;
        $file = $this->request->getFile('file');
        if (!$file || !$file->isValid() || $file->hasMoved()) return $this->error('Upload a valid CSV file.', 422);
        if ($file->getSize() > 5 * 1024 * 1024) return $this->error('CSV file must be 5 MB or smaller.', 422);
        $handle = fopen($file->getTempName(), 'r');
        if (!$handle) return $this->error('Could not read the uploaded CSV file.', 422);

        $headers = fgetcsv($handle);
        if (!$headers) { fclose($handle); return $this->error('The CSV file is empty.', 422); }
        $headers = array_map(static function ($value) { return strtolower(trim(str_replace("\xEF\xBB\xBF", '', (string) $value))); }, $headers);
        if (count($headers) !== count(array_unique($headers))) { fclose($handle); return $this->error('The CSV contains duplicate column names.', 422); }
        $required = ['name', 'country_code', 'phone', 'status'];
        $optional = ['email', 'company', 'source'];
        if ($missing = array_diff($required, $headers)) { fclose($handle); return $this->error('Missing required CSV columns: ' . implode(', ', $missing), 422); }

        $indexes = array_flip($headers);
        $success = 0;
        $errors = [];
        $seen = [];
        $rowNumber = 1;
        $processed = 0;
        $db = db_connect();
        $model = new LeadModel();
        while (($cells = fgetcsv($handle)) !== false) {
            $rowNumber++;
            if (!array_filter($cells, static fn($value) => trim((string) $value) !== '')) continue;
            if (++$processed > 5000) { $errors[] = ['row' => $rowNumber, 'errors' => ['CSV is limited to 5,000 data rows']]; break; }
            $row = [];
            foreach (array_merge($required, $optional) as $column) if (isset($indexes[$column])) $row[$column] = trim((string) ($cells[$indexes[$column]] ?? ''));
            $row['phone'] = preg_replace('/[\s()-]/', '', $row['phone'] ?? '');
            $rowErrors = [];
            if (mb_strlen($row['name'] ?? '') < 2 || mb_strlen($row['name'] ?? '') > 150) $rowErrors[] = 'name must be between 2 and 150 characters';
            if (!preg_match('/^\+[1-9][0-9]{0,3}$/', $row['country_code'] ?? '')) $rowErrors[] = 'country_code must look like +1 or +91';
            if (mb_strlen($row['phone']) < 3 || mb_strlen($row['phone']) > 32) $rowErrors[] = 'phone must be between 3 and 32 characters';
            if (!in_array($row['status'] ?? '', $this->statuses, true)) $rowErrors[] = 'unknown status';
            if (!empty($row['email']) && !filter_var($row['email'], FILTER_VALIDATE_EMAIL)) $rowErrors[] = 'invalid email';
            $key = ($row['country_code'] ?? '') . '|' . ($row['phone'] ?? '');
            if (isset($seen[$key])) $rowErrors[] = 'duplicate phone in this file';
            if (!$rowErrors && $db->table('leads')->where('country_code', $row['country_code'])->where('phone', $row['phone'])->countAllResults()) $rowErrors[] = 'duplicate phone already exists';
            if ($rowErrors) { $errors[] = ['row' => $rowNumber, 'errors' => $rowErrors]; continue; }
            $seen[$key] = true;
            if (!$model->insert($row + ['created_by' => $this->user()['id']])) { $errors[] = ['row' => $rowNumber, 'errors' => ['could not save this lead']]; continue; }
            $success++;
        }
        fclose($handle);
        return $this->respond(['successful_rows' => $success, 'failed_rows' => count($errors), 'errors' => $errors]);
    }
    public function export(){if($e=$this->adminOnly())return $e;$b=$this->leadQuery();$s=trim((string)$this->request->getGet('search'));$status=$this->request->getGet('status');if($s!=='')$b->groupStart()->like('l.name',$s)->orLike('l.phone',$s)->orLike('l.country_code',$s)->groupEnd();if($status)$b->where('l.status',$status);$rows=$b->orderBy('l.created_at','DESC')->get()->getResultArray();$o=fopen('php://temp','w+');fputcsv($o,['name','country_code','phone','email','company','source','status','created_by','created_at']);foreach($rows as $r)fputcsv($o,[$r['name'],$r['country_code'],$r['phone'],$r['email'],$r['company'],$r['source'],$r['status'],$r['creator'],$r['created_at']]);rewind($o);$csv=stream_get_contents($o);fclose($o);return $this->response->setHeader('Content-Type','text/csv; charset=utf-8')->setHeader('Content-Disposition','attachment; filename="leads.csv"')->setBody($csv);}
}
