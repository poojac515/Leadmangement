import { useRef, useState } from 'react';
import { ArrowDownToLine, CheckCircle2, FileUp, UploadCloud, XCircle } from 'lucide-react';
import api from './api';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const TEMPLATE = 'name,country_code,phone,email,company,source,status\nAva Patel,+91,9876543210,ava@example.com,Acme,Website,New\n';

export default function ImportLeads({ user }) {
  const fileInput = useRef(null);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const canImport = user?.role === 'Admin' || user?.permissions?.includes('leads_import');

  const downloadTemplate = () => {
    const url = URL.createObjectURL(new Blob([TEMPLATE], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'leads-import-template.csv';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const selectFile = selected => {
    setError('');
    setResult(null);
    if (!selected) return;
    if (!selected.name.toLowerCase().endsWith('.csv') && selected.type !== 'text/csv') {
      setFile(null);
      setError('Choose a CSV file.');
      return;
    }
    if (selected.size > MAX_FILE_SIZE) {
      setFile(null);
      setError('The CSV file must be 5 MB or smaller.');
      return;
    }
    setFile(selected);
  };

  const submit = async event => {
    event.preventDefault();
    if (!file || busy) return;
    setError('');
    setResult(null);
    const body = new FormData();
    body.append('file', file);
    setBusy(true);
    try {
      const { data } = await api.post('/leads/import', body);
      setResult(data);
    } catch (e) {
      const details = e.response?.data?.errors;
      setError(Array.isArray(details) ? details.join(', ') : (e.response?.data?.message || 'Import failed. Check your connection and CSV columns, then try again.'));
    } finally {
      setBusy(false);
    }
  };

  if (!canImport) return <section className="panel access-denied"><FileUp size={25}/><h2>Import permission required</h2><p>Your role does not have permission to import leads.</p></section>;

  return <>
    <div className="page-heading"><div><div className="eyebrow">LEAD OPERATIONS</div><h1>Import leads</h1><p className="heading-sub">Add multiple leads from a CSV file.</p></div><button type="button" className="btn-outline" onClick={downloadTemplate}><ArrowDownToLine size={16}/> Download template</button></div>
    <section className="panel import-panel">
      <div className="panel-heading"><div><h2>Upload a CSV</h2><p>Required: name, country_code, phone, status. Optional: email, company, source. Maximum file size: 5 MB.</p></div></div>
      <form onSubmit={submit}>
        <button type="button" className={`import-dropzone${dragging ? ' is-dragging' : ''}`} onClick={() => fileInput.current?.click()} onDragOver={event => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); selectFile(event.dataTransfer.files?.[0]); }}>
          <span className="import-drop-icon"><UploadCloud size={22}/></span><b>{file ? file.name : 'Choose a CSV file'}</b><span>{file ? `${(file.size / 1024).toFixed(1)} KB · click to change` : 'Drop your file here or click to browse'}</span>
          <input ref={fileInput} type="file" accept=".csv,text/csv" hidden onChange={event => { selectFile(event.target.files?.[0]); event.target.value = ''; }}/>
        </button>
        {error && <div className="form-error import-error" role="alert">{error}</div>}
        <div className="import-actions"><button type="button" className="btn-outline" disabled={!file && !result && !error} onClick={() => { setFile(null); setResult(null); setError(''); }}><XCircle size={15}/> Clear</button><button className="btn-primary" disabled={busy || !file}><FileUp size={16}/>{busy ? 'Importing…' : 'Import leads'}</button></div>
      </form>
    </section>
    {result && <section className="panel import-results" aria-live="polite"><div className="panel-heading"><div><h2>Import summary</h2><p>Successful rows were saved. Rows with errors were skipped.</p></div></div><div className="import-counts"><div><CheckCircle2 size={18}/><b>{result.successful_rows ?? 0}</b><span>Imported</span></div><div><XCircle size={18}/><b>{result.failed_rows ?? 0}</b><span>Failed</span></div></div>{result.errors?.length > 0 && <div className="import-error-list"><h3>Rows to fix</h3>{result.errors.map((item, index) => <p key={`${item.row}-${index}`}><b>Row {item.row}:</b> {(item.errors || []).join(', ')}</p>)}</div>}</section>}
    <div className="page-footer"><span>Duplicate country-code and phone combinations are rejected.</span><span>CSV import</span></div>
  </>;
}
