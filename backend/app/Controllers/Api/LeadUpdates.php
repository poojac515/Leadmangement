<?php
namespace App\Controllers\Api;
class LeadUpdates extends BaseApiController
{
    private array $statuses=['New','Contacted','Interested','Follow-up','Converted','Not Interested'];
    public function index($leadId=null){if(!$this->accessibleLead((int)$leadId))return $this->error('Lead not found.',404);$r=db_connect()->table('lead_updates u')->select('u.*, users.name AS user')->join('users','users.id=u.user_id')->where('u.lead_id',$leadId)->orderBy('u.created_at','DESC')->get()->getResultArray();return $this->respond(['data'=>$r]);}
    public function create($leadId=null)
    {
        if (!$this->accessibleLead((int) $leadId)) return $this->error('Lead not found.', 404);
        $data = $this->request->getJSON(true) ?? [];
        $message = trim((string) ($data['message'] ?? ''));
        $date = trim((string) ($data['next_interaction_date'] ?? ''));
        $errors = [];
        if (!in_array($data['status'] ?? '', $this->statuses, true)) $errors['status'] = 'Select a valid status.';
        if ($message === '' || mb_strlen($message) > 5000) $errors['message'] = 'Enter a note of 1 to 5,000 characters.';
        if ($date !== '') {
            $parsed = \DateTime::createFromFormat('!Y-m-d', $date);
            if (!$parsed || $parsed->format('Y-m-d') !== $date) $errors['next_interaction_date'] = 'Use a valid date.';
        }
        if ($errors) return $this->error('Please check this update.', 422, $errors);

        $db = db_connect();
        $createdAt = date('Y-m-d H:i:s');
        $db->transBegin();
        $db->table('lead_updates')->insert([
            'lead_id' => (int) $leadId,
            'user_id' => $this->user()['id'],
            'status' => $data['status'],
            'message' => $message,
            'next_interaction_date' => $date !== '' ? $date : null,
            'created_at' => $createdAt,
        ]);
        $updateId = $db->insertID();
        $db->table('leads')->where('id', (int) $leadId)->update(['status' => $data['status']]);
        if ($db->transStatus() === false || !$updateId) {
            $db->transRollback();
            return $this->error('Could not save this update. Please try again.', 500);
        }
        $db->transCommit();
        $saved = $db->table('lead_updates u')->select('u.*, users.name AS user')->join('users', 'users.id = u.user_id')->where('u.id', $updateId)->get()->getRowArray();
        return $this->respondCreated(['message' => 'Update added.', 'data' => $saved]);
    }
}
