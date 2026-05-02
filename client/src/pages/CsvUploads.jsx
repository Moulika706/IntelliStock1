import { useState, useEffect, useRef } from 'react';
import api from '../api';
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle, RefreshCw, FileWarning } from 'lucide-react';
import { format } from 'date-fns';

export default function CsvUploads() {
  const [file, setFile] = useState(null);
  const [uploadType, setUploadType] = useState('inventory');
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [reports, setReports] = useState([]);
  const fileInputRef = useRef(null);

  const fetchReports = async () => {
    try {
      const { data } = await api.get('/upload/cleaning-reports');
      setReports(data.reports);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;

    setUploading(true);
    setResult(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const endpoint = uploadType === 'inventory' ? '/upload/inventory' : '/upload/billing';
      const { data } = await api.post(endpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setResult({ success: true, data });
      fetchReports();
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      setResult({ success: false, message: err.response?.data?.message || 'Upload failed' });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto h-full flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold text-white mb-2">Automated Data Ingestion</h1>
        <p className="text-white/50 text-sm">Upload messy CSV files. The embedded ML Pipeline uses AI Fuzzy Matching to clean anomalies and map units before saving.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Upload Form */}
        <div className="glass-card p-6 flex flex-col items-center justify-center border-dashed border-2 border-white/20 hover:border-brand/50 transition-colors">
          <form onSubmit={handleUpload} className="w-full flex flex-col items-center">
            
            <div className="flex gap-4 w-full mb-6">
              <label className={`flex-1 p-3 rounded-lg border cursor-pointer text-center transition-colors ${uploadType === 'inventory' ? 'bg-brand/20 border-brand text-brand font-bold' : 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10'}`}>
                <input type="radio" name="type" className="hidden" checked={uploadType === 'inventory'} onChange={() => setUploadType('inventory')} />
                Inventory Stock (CSV)
              </label>
              <label className={`flex-1 p-3 rounded-lg border cursor-pointer text-center transition-colors ${uploadType === 'billing' ? 'bg-purple-500/20 border-purple-500 text-purple-400 font-bold' : 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10'}`}>
                <input type="radio" name="type" className="hidden" checked={uploadType === 'billing'} onChange={() => setUploadType('billing')} />
                Billing Data (CSV)
              </label>
            </div>

            <input 
              type="file" 
              accept=".csv" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileChange} 
            />
            
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="w-48 h-48 rounded-full bg-white/5 border border-white/10 flex flex-col items-center justify-center cursor-pointer hover:bg-white/10 transition-colors group mb-6"
            >
              <Upload size={48} className={`mb-3 ${file ? 'text-green' : 'text-white/30 group-hover:text-brand'}`} />
              <p className="text-sm font-medium text-white/60">{file ? file.name : 'Select CSV File'}</p>
              <p className="text-xs text-white/30 mt-1">{file ? `${(file.size / 1024).toFixed(1)} KB` : 'Max 50MB'}</p>
            </div>

            <button 
              type="submit" 
              disabled={!file || uploading}
              className="w-full btn-primary h-12 flex items-center justify-center gap-2 font-bold tracking-wide disabled:opacity-50"
            >
              {uploading ? <RefreshCw className="animate-spin" /> : <FileSpreadsheet />}
              {uploading ? 'Processing AI Data Maps...' : 'Upload & Clean Data'}
            </button>
          </form>

          {/* Results Block */}
          {result && (
            <div className={`mt-6 w-full p-4 rounded-xl border ${result.success ? 'bg-green/10 border-green/30' : 'bg-red/10 border-red/30'}`}>
              {result.success ? (
                <div>
                  <div className="flex items-center gap-2 text-green font-bold mb-2">
                    <CheckCircle2 /> <p>Successfully Processed</p>
                  </div>
                  <p className="text-sm text-white/70">Rows Processed: {result.data.data_length || result.data.cleaned_data?.length || 0}</p>
                  {result.data.cleaning_stats && (
                    <div className="mt-3 p-3 bg-black/20 rounded-lg text-xs space-y-1">
                      <p className="text-white/60">Changes Applied: <span className="text-orange font-bold font-mono">{result.data.cleaning_stats.changes_made}</span></p>
                      <p className="text-white/60">Error Rows Dropped: <span className="text-red font-bold font-mono">{result.data.cleaning_stats.error_rows}</span></p>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2 text-red font-bold">
                  <AlertCircle /> <p>{result.message}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Cleaning Reports History */}
        <div className="glass-panel overflow-hidden flex flex-col">
          <div className="p-4 border-b border-white/5 bg-white/5">
            <h2 className="font-bold text-white flex items-center gap-2"><FileWarning size={18} className="text-brand" /> RapidFuzz Cleaning Reports</h2>
          </div>
          <div className="flex-1 overflow-auto p-4 space-y-3">
            {reports.length === 0 ? (
              <p className="text-white/30 text-center mt-10">No cleaning reports available</p>
            ) : (
              reports.map(report => (
                <div key={report._id} className="bg-black/20 border border-white/5 rounded-lg p-4 hover:border-brand/30 transition-colors">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-white/40 truncate max-w-[200px]" title={report.original_filename}>
                      {report.original_filename}
                    </span>
                    <span className="text-xs text-white/30">
                      {report.uploaded_at ? format(new Date(report.uploaded_at), 'dd MMM, HH:mm') : 'N/A'}
                    </span>
                  </div>
                  <div className="flex gap-4 mt-3">
                    <div>
                      <p className="text-[10px] text-white/40 uppercase">Rows Valid</p>
                      <p className="text-lg font-bold text-green">{report.cleaned_rows}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-white/40 uppercase">Fuzz Changes</p>
                      <p className="text-lg font-bold text-orange">{report.changes?.length || 0}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-white/40 uppercase">Errors</p>
                      <p className="text-lg font-bold text-red">{report.error_rows}</p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
