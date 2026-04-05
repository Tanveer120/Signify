import { useState, useEffect, useRef, useCallback } from 'react';
import { docTypeService, fileService } from '../services';
import { useToast } from '../components/Toast';
import CustomSelect from '../components/CustomSelect';
import { Upload, FileText, Clock, CheckCircle, AlertCircle, Download, Loader2, ChevronDown } from 'lucide-react';

const POLL_INTERVAL = 2000;
const POLL_TIMEOUT = 60000;

export default function UserDashboard() {
  const { addToast } = useToast();
  const [docTypes, setDocTypes] = useState([]);
  const [selectedType, setSelectedType] = useState('');
  const [files, setFiles] = useState([]);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statuses, setStatuses] = useState({});
  const pollTimersRef = useRef({});
  const timeoutTimersRef = useRef({});
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchDocTypes();
    return cleanupAllTimers;
  }, []);

  const cleanupAllTimers = useCallback(() => {
    Object.values(pollTimersRef.current).forEach(clearInterval);
    Object.values(timeoutTimersRef.current).forEach(clearTimeout);
    pollTimersRef.current = {};
    timeoutTimersRef.current = {};
  }, []);

  const cleanupFileTimers = useCallback((filename) => {
    if (pollTimersRef.current[filename]) {
      clearInterval(pollTimersRef.current[filename]);
      delete pollTimersRef.current[filename];
    }
    if (timeoutTimersRef.current[filename]) {
      clearTimeout(timeoutTimersRef.current[filename]);
      delete timeoutTimersRef.current[filename];
    }
  }, []);

  const fetchDocTypes = async () => {
    try {
      const res = await docTypeService.getAll();
      setDocTypes(res.data);
      if (res.data.length > 0) {
        setSelectedType(String(res.data[0].ID));
      }
    } catch {
      addToast('Failed to load document types', 'error');
    }
  };

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const droppedFiles = Array.from(e.dataTransfer.files).filter(
      (f) => f.type === 'application/pdf'
    );

    if (droppedFiles.length === 0) {
      addToast('Only PDF files are allowed', 'warning');
      return;
    }

    handleFiles(droppedFiles);
  }, [addToast]);

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files).filter(
      (f) => f.type === 'application/pdf'
    );
    if (selected.length === 0) {
      addToast('Only PDF files are allowed', 'warning');
      return;
    }
    handleFiles(selected);
    e.target.value = '';
  };

  const handleFiles = (newFiles) => {
    const maxSize = 10 * 1024 * 1024;
    const valid = newFiles.filter((f) => {
      if (f.size > maxSize) {
        addToast(`${f.name} exceeds 10MB limit`, 'warning');
        return false;
      }
      return true;
    });

    if (valid.length > 0) {
      setFiles((prev) => [...prev, ...valid]);
    }
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpload = async () => {
    if (!selectedType) {
      addToast('Please select a document type', 'warning');
      return;
    }
    if (files.length === 0) {
      addToast('Please select files to upload', 'warning');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('typeId', selectedType);
    files.forEach((file) => formData.append('files', file));

    try {
      const res = await fileService.upload(formData);
      addToast(`${res.data.uploaded.length} file(s) uploaded`, 'success');

      const newStatuses = {};
      const currentTypeId = selectedType;

      res.data.uploaded.forEach((uploaded) => {
        newStatuses[uploaded.filename] = {
          status: 'waiting',
          signedFilename: null,
          progress: 0,
          startTime: Date.now(),
        };
        startPolling(uploaded.filename, currentTypeId);
      });

      setStatuses((prev) => ({ ...prev, ...newStatuses }));
      setFiles([]);
    } catch (err) {
      addToast(err.response?.data?.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const startPolling = (filename, typeId) => {
    const timer = setInterval(async () => {
      try {
        const res = await fileService.checkStatus(filename, typeId);
        const { ready, signedFilename } = res.data;

        setStatuses((prev) => {
          const current = prev[filename];
          if (!current || current.status === 'ready' || current.status === 'error' || current.status === 'timeout') {
            return prev;
          }

          return {
            ...prev,
            [filename]: {
              ...current,
              status: ready ? 'ready' : 'waiting',
              signedFilename: signedFilename || current.signedFilename,
              progress: ready ? 100 : Math.min(
                ((Date.now() - current.startTime) / POLL_TIMEOUT) * 100,
                95
              ),
            },
          };
        });

        if (ready) {
          cleanupFileTimers(filename);
          addToast(`${filename} is ready for download!`, 'success');
        }
      } catch {
        cleanupFileTimers(filename);
        setStatuses((prev) => ({
          ...prev,
          [filename]: { ...prev[filename], status: 'error' },
        }));
      }
    }, POLL_INTERVAL);

    pollTimersRef.current[filename] = timer;

    const timeoutTimer = setTimeout(() => {
      if (pollTimersRef.current[filename]) {
        cleanupFileTimers(filename);
        setStatuses((prev) => {
          const current = prev[filename];
          if (current && current.status !== 'ready') {
            addToast(`Timeout: ${filename} not signed within 60 seconds`, 'error');
            return { ...prev, [filename]: { ...current, status: 'timeout' } };
          }
          return prev;
        });
      }
    }, POLL_TIMEOUT);

    timeoutTimersRef.current[filename] = timeoutTimer;
  };

  const handleDownload = async (filename) => {
    try {
      const res = await fileService.download(filename, selectedType);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', statuses[filename]?.signedFilename || filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      addToast('Download started', 'success');
    } catch {
      addToast('Download failed', 'error');
    }
  };

  const statusConfig = {
    uploading: { icon: Loader2, color: 'text-blue-600', bg: 'bg-blue-50', label: 'Uploading...' },
    waiting: { icon: Clock, color: 'text-yellow-600', bg: 'bg-yellow-50', label: 'Waiting for signature...' },
    ready: { icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50', label: 'Ready to download' },
    error: { icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-50', label: 'Error processing file' },
    timeout: { icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-50', label: 'Timed out (60s)' },
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Upload Documents</h1>
        <p className="text-gray-500 mt-1">Upload PDFs for signing</p>
      </div>

      <div className="card mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Document Type</label>
        <CustomSelect
          options={docTypes.map(dt => ({ value: dt.ID, label: dt.NAME }))}
          value={selectedType}
          onChange={setSelectedType}
          placeholder="Select Document Type"
        />
        {docTypes.length === 0 && (
          <p className="text-sm text-gray-400 mt-2">No document types available. Contact your admin.</p>
        )}
      </div>

      <div
        className={`drop-zone mb-6 ${dragActive ? 'drag-active' : ''}`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter') fileInputRef.current?.click(); }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />
        <Upload className="w-10 h-10 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-600 font-medium">
          Drag & drop PDF files here, or click to browse
        </p>
        <p className="text-gray-400 text-sm mt-1">PDF only, max 10MB per file</p>
      </div>

      {files.length > 0 && (
        <div className="card mb-6">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">
            Selected Files ({files.length})
          </h3>
          <div className="space-y-2">
            {files.map((file, idx) => (
              <div key={idx} className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm font-medium text-gray-700">{file.name}</p>
                    <p className="text-xs text-gray-400">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); removeFile(idx); }}
                  className="text-gray-400 hover:text-red-500 transition-colors"
                >
                  <AlertCircle className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
          <button
            onClick={handleUpload}
            className="btn-primary mt-4 w-full"
            disabled={uploading}
          >
            {uploading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                Uploading...
              </span>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Upload {files.length} File{files.length > 1 ? 's' : ''}
              </>
            )}
          </button>
        </div>
      )}

      {Object.keys(statuses).length > 0 && (
        <div className="card">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Processing Status</h3>
          <div className="space-y-4">
            {Object.entries(statuses).map(([filename, status]) => {
              const config = statusConfig[status.status] || statusConfig.waiting;
              const Icon = config.icon;

              return (
                <div key={filename} className="border border-gray-100 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <div className={`p-1.5 rounded-lg ${config.bg}`}>
                        <Icon className={`w-4 h-4 ${config.color} ${status.status === 'waiting' ? 'pulse-dot' : ''}`} />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-700">{filename}</p>
                        <p className={`text-xs ${config.color}`}>{config.label}</p>
                      </div>
                    </div>
                    {status.status === 'ready' && (
                      <button
                        onClick={() => handleDownload(filename)}
                        className="btn-primary text-sm py-1.5 px-3"
                      >
                        <Download className="w-4 h-4 mr-1" />
                        Download
                      </button>
                    )}
                  </div>
                  {status.status === 'waiting' && (
                    <div className="w-full bg-gray-100 rounded-full h-1.5 mt-2">
                      <div
                        className="bg-brand-500 h-1.5 rounded-full transition-all duration-1000"
                        style={{ width: `${status.progress}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
