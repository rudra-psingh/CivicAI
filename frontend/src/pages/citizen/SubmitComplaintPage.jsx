import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  BrainCircuit,
  Building2,
  CheckCircle2,
  Crosshair,
  ImagePlus,
  Loader2,
  MapPin,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import api from '../../api/client';
import DashboardLayout from '../../components/layout/DashboardLayout';
import CivicMap from '../../components/common/CivicMap';
import { PriorityBadge } from '../../components/common/Badges';

export default function SubmitComplaintPage() {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [area, setArea] = useState('Shivajinagar');
  const [coords, setCoords] = useState({ latitude: 18.5204, longitude: 73.8567 });
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');

  const [aiPreview, setAiPreview] = useState(null);
  const [dupPreview, setDupPreview] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5MB.');
      return;
    }
    setError('');
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser. Click the map to set coordinates.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setCoords({ latitude: lat, longitude: lng });
        if (!address.trim()) {
          setAddress(`Detected GPS Location (${lat}, ${lng})`);
        }
        setLocating(false);
      },
      () => {
        setError('Could not access browser GPS. Please click directly on the map or enter coordinates.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const handleRunAIPreview = async () => {
    if (title.trim().length < 3 || description.trim().length < 5) {
      setError('Please enter a title and detailed description first so CivicAI can classify the issue.');
      return;
    }
    setError('');
    setAnalyzing(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('latitude', String(coords.latitude));
      formData.append('longitude', String(coords.longitude));
      if (imageFile) formData.append('image', imageFile);

      const res = await api.post('/complaints/preview-ai', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setAiPreview(res.data.prediction);
      setDupPreview(res.data.duplicates || []);
    } catch (err) {
      setError(err.response?.data?.message || 'AI preview failed. You can still submit the complaint.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (title.trim().length < 4 || description.trim().length < 10) {
      setError('Please provide a clear title (min 4 chars) and detailed description (min 10 chars).');
      return;
    }
    if (!address.trim()) {
      setError('Please enter the street address or landmark.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('address', address.trim());
      formData.append('area', area.trim() || 'Central Ward');
      formData.append('latitude', String(coords.latitude));
      formData.append('longitude', String(coords.longitude));
      if (imageFile) {
        formData.append('image', imageFile);
      }

      const res = await api.post('/complaints', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      navigate(`/citizen/confirmation/${res.data.complaint._id}`, {
        state: { complaint: res.data.complaint },
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit complaint. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      title="Report a Civic Issue"
      subtitle="Submit infrastructure problems with photo evidence, GPS coordinates, and live AI classification"
    >
      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form Column */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <h2 className="text-base font-bold text-slate-900">1. Issue Details</h2>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Complaint Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Deep pothole flooding outside central hospital gate"
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Detailed Description *
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the exact problem, severity, nearby landmarks (school, hospital, bus stop), and any immediate safety hazards..."
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
              <p className="mt-1 text-[11px] text-slate-400">
                Tip: Mentioning nearby schools, hospitals, open manholes, or sparking wires helps the AI prioritize safety hazards accurately.
              </p>
            </div>

            {/* Image Upload */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Photo Evidence (Optional, JPG/PNG/WEBP up to 5MB)
              </label>
              {imagePreview ? (
                <div className="relative rounded-xl border border-slate-200 overflow-hidden bg-slate-50">
                  <img src={imagePreview} alt="Preview" className="h-52 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setImageFile(null);
                      setImagePreview('');
                    }}
                    className="absolute right-3 top-3 rounded-full bg-slate-900/80 p-1.5 text-white hover:bg-slate-900"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-6 hover:border-teal-500 hover:bg-teal-50/20 transition-colors">
                  <ImagePlus className="h-8 w-8 text-slate-400" />
                  <span className="mt-2 text-sm font-medium text-slate-700">Click to upload issue photograph</span>
                  <span className="mt-0.5 text-xs text-slate-400">AI analyzes both text & visual image cues</span>
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} className="hidden" />
                </label>
              )}
            </div>
          </div>

          {/* Location Selection */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-teal-600" />
                2. Location & Pin Selection
              </h2>
              <button
                type="button"
                onClick={handleDetectLocation}
                disabled={locating}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-100 transition-colors"
              >
                {locating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Crosshair className="h-3.5 w-3.5" />}
                Detect My Location
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Street Address / Landmark *
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="e.g., Near FC Road Signal, Gate 2"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1">
                  Ward / Area
                </label>
                <input
                  type="text"
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder="e.g., Shivajinagar"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </div>
            </div>

            <p className="text-xs text-slate-500">
              Click anywhere on the map below to move the issue pin (Current: <b>{coords.latitude}</b>, <b>{coords.longitude}</b>)
            </p>
            <CivicMap
              pickerMode
              height="260px"
              selectedPosition={coords}
              onSelectLocation={(lat, lng) => setCoords({ latitude: lat, longitude: lng })}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleRunAIPreview}
              disabled={analyzing}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition-colors"
            >
              {analyzing ? <Loader2 className="h-4 w-4 animate-spin" /> : <BrainCircuit className="h-4 w-4 text-teal-600" />}
              Preview AI Classification
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-7 py-3 text-sm font-bold text-white shadow-sm hover:bg-teal-700 disabled:opacity-60 transition-colors"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {submitting ? 'Submitting & Analyzing...' : 'Submit Complaint'}
            </button>
          </div>
        </form>

        {/* AI Classification Preview Panel */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sticky top-24 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">AI Classification Preview</h3>
                  <p className="text-xs text-slate-500">Live Scikit-learn NLP & Duplicate Check</p>
                </div>
              </div>
              {aiPreview && (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                  {aiPreview.modelVersion}
                </span>
              )}
            </div>

            {!aiPreview ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center space-y-3">
                <BrainCircuit className="h-9 w-9 text-slate-400 mx-auto" />
                <p className="text-sm font-medium text-slate-700">Ready to analyze your complaint</p>
                <p className="text-xs text-slate-500">
                  Enter your title and description, then click <b>Preview AI Classification</b> to inspect the predicted
                  category, confidence, priority score, department routing, and nearby duplicates before submitting.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="rounded-xl bg-slate-900 p-4 text-white">
                  <div className="flex items-center justify-between">
                    <span className="text-xs uppercase tracking-wider text-teal-300 font-semibold">Predicted Category</span>
                    <span className="text-xs font-bold text-teal-400">
                      {Math.round((aiPreview.confidence || 0) * 100)}% Confidence
                    </span>
                  </div>
                  <p className="mt-1 text-xl font-extrabold">{aiPreview.predictedCategory}</p>
                  <div className="mt-3 h-2 w-full rounded-full bg-slate-700 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-teal-400 transition-all"
                      style={{ width: `${Math.round((aiPreview.confidence || 0) * 100)}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200 p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Priority Level</p>
                    <div className="mt-1.5 flex items-center justify-between">
                      <PriorityBadge priority={aiPreview.predictedPriority} />
                      <span className="text-xs font-bold text-slate-700">{aiPreview.priorityScore}/100</span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Target Dept</p>
                    <p className="mt-1 text-xs font-bold text-slate-900 flex items-center gap-1">
                      <Building2 className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                      <span className="truncate">{aiPreview.recommendedDepartment?.name}</span>
                    </p>
                  </div>
                </div>

                {aiPreview.keywords?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-slate-700 mb-1.5">Top Explainable NLP Keywords</p>
                    <div className="flex flex-wrap gap-1.5">
                      {aiPreview.keywords.map((kw) => (
                        <span key={kw} className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 border border-teal-200">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {aiPreview.priorityReasons?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-slate-700 mb-1.5">Priority Reasoning</p>
                    <ul className="space-y-1 text-xs text-slate-600">
                      {aiPreview.priorityReasons.map((r, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {aiPreview.imageAnalysis?.analyzed && (
                  <div className="rounded-xl bg-slate-50 p-3 border border-slate-200">
                    <p className="text-xs font-semibold text-slate-800">Visual Image Analysis ({aiPreview.imageAnalysis.dimensions})</p>
                    <ul className="mt-1 space-y-1 text-[11px] text-slate-600">
                      {(aiPreview.imageAnalysis.visualSignals || []).map((s, idx) => (
                        <li key={idx}>• {s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {dupPreview.length > 0 && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-800">
                      <AlertTriangle className="h-4 w-4" />
                      Possible Nearby Duplicate Detected ({dupPreview.length})
                    </div>
                    <div className="mt-2 space-y-2">
                      {dupPreview.map((d) => (
                        <div key={d.complaintId} className="rounded-lg bg-white p-2.5 text-xs border border-amber-200">
                          <div className="flex items-center justify-between font-semibold text-slate-900">
                            <span>{d.complaintId}</span>
                            <span className="text-amber-700">{Math.round(d.similarityScore * 100)}% match</span>
                          </div>
                          <p className="mt-0.5 text-slate-700">{d.title}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">{d.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
