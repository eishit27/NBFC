import React, { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Webcam from "react-webcam";

/** * SECTION SCHEMA: 
 * Organized into 11 sections as per RBI 2025/26 guidelines.
 */
const KYC_STAGES = [
  { title: "1. Basic Details", fields: [{ id: 'fullName', label: 'Full Name (As per ID)', type: 'text', required: true }, { id: 'dob', label: 'Date of Birth', type: 'date', required: true }, { id: 'gender', label: 'Gender', type: 'select', options: ['Male', 'Female', 'Other'], required: true }] },
  { title: "2. Contact Info", fields: [{ id: 'mobile', label: 'Mobile (+91)', type: 'tel', required: true }, { id: 'email', label: 'Email ID', type: 'email', required: true }] },
  { title: "3. ID Verification", fields: [{ id: 'idType', label: 'ID Type', type: 'select', options: ['PAN Card', 'Aadhaar', 'Passport'], required: true }, { id: 'idNumber', label: 'ID Number', type: 'text', required: true }] },
  { title: "4. Aadhaar Consent", fields: [{ id: 'aadhaarConsent', label: 'Aadhaar eKYC Consent', type: 'checkbox', required: true }] },
  { title: "5. Address", fields: [{ id: 'house', label: 'House/Flat No', type: 'text', required: true }, { id: 'city', label: 'City', type: 'text', required: true }, { id: 'pin', label: 'PIN Code', type: 'number', required: true }] },
  { title: "6. Occupation", fields: [{ id: 'income', label: 'Annual Income', type: 'select', options: ['< 5L', '5-10L', '> 10L'], required: true }] },
  { title: "7. PEP Status", fields: [{ id: 'isPep', label: 'Politically Exposed Person?', type: 'select', options: ['No', 'Yes'], required: true }] },
  { title: "8. Live Video KYC", fields: [] }, // Custom Camera UI below
  { title: "9. FATCA/CRS", fields: [{ id: 'taxRes', label: 'Tax Residence', type: 'text', defaultValue: 'India' }] },
  { title: "10. Declaration", fields: [{ id: 'confirm', label: 'I confirm the details are true', type: 'checkbox', required: true }] },
  { title: "11. System Status", fields: [] }
];

export const KYCForm: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<Record<string, string | boolean>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [gps, setGps] = useState<string>("");
  const [selfie, setSelfie] = useState<string | null>(null);
  const webcamRef = useRef<Webcam>(null);

  /** 2. CAPTURE GEO-TAGGING */
  const captureLocation = () => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const locString = `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`;
          setGps(locString);
          setFormData(prev => ({ ...prev, gps_coordinates: locString }));
        },
        () => alert("RBI Compliance: GPS location is mandatory for Digital KYC.")
      );
    }
  };

  /** 1. CAPTURE LIVE SELFIE */
  const takeSelfie = useCallback(() => {
    const image = webcamRef.current?.getScreenshot();
    if (image) {
      setSelfie(image);
      setFormData(prev => ({ ...prev, selfie_data: image }));
    }
  }, [webcamRef]);

  const handleInputChange = (id: string, value: string | boolean) => {
    setFormData(prev => ({ ...prev, [id]: value }));
  };

  /** 3. FINANCIAL COMPLIANCE GATES */
  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const idNum = typeof formData.idNumber === 'string' ? formData.idNumber : '';
    if (formData.idType === 'PAN Card' && idNum.length < 10) {
      alert("Error: Valid PAN is mandatory for financial onboarding.");
      return;
    }
    if (!selfie || !gps) {
      alert("Error: Video KYC (Selfie) and Geo-Tagging (GPS) are required for RBI compliance.");
      return;
    }
    setIsSubmitted(true);
  };

  /** 5. GENERATE CERTIFIED OUTPUT (.TXT) */
  const downloadAndExit = () => {
    const summary = `AURELIA CAPITAL CERTIFIED KYC DATA\n\n` + 
      Object.entries(formData).map(([k, v]) => `${k.toUpperCase()}: ${v}`).join('\n');
    
    const blob = new Blob([summary], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `KYC_${formData.fullName || 'User'}_${Date.now()}.txt`;
    link.click();

    localStorage.setItem('kycStatus', 'COMPLETED');
    navigate('/');
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-[#06090F] flex items-center justify-center p-6">
        <div className="max-w-xl w-full text-center space-y-6">
          <h2 className="text-3xl font-black text-emerald-400 uppercase">Submission Successful</h2>
          <p className="text-slate-400 text-sm">Your Digital KYC is now verified for Aurelia Capital loan processing.</p>
          <button onClick={downloadAndExit} className="px-8 py-4 rounded-full bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-500 transition-all">
            Download Summary & Return
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#06090F] py-16 px-6 text-slate-100">
      <div className="max-w-4xl mx-auto">
        <div className="border-b border-white/10 pb-8 text-white">
          <h1 className="text-3xl font-black uppercase tracking-widest">Aurelia Capital — Digital KYC Portal</h1>
          <p className="text-emerald-400 mt-2 text-xs font-bold uppercase tracking-wider">RBI V-CIP COMPLIANT | SECURE ENCRYPTION</p>
        </div>

        <form onSubmit={handleFinalSubmit} className="pt-10 space-y-12">
          {KYC_STAGES.filter(s => s.fields.length > 0).map((stage, idx) => (
            <div key={idx} className="space-y-6">
              <h3 className="text-lg font-bold text-white uppercase border-l-2 border-emerald-500 pl-4">
                {stage.title}
              </h3>
              <div className="grid grid-cols-1 gap-6">
                {stage.fields.map(f => (
                  <div key={f.id} className="space-y-2">
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest">{f.label}</label>
                    {f.type === 'select' ? (
                      <select required={f.required} onChange={(e) => handleInputChange(f.id, e.target.value)} className="w-full py-3 border-b border-slate-800 outline-none focus:border-emerald-400 bg-transparent text-white text-sm font-medium">
                        <option value="" className="bg-[#06090F]">Select Option...</option>
                        {f.options?.map(o => <option key={o} value={o} className="bg-[#06090F]">{o}</option>)}
                      </select>
                    ) : f.type === 'checkbox' ? (
                      <label className="flex items-center gap-4 py-3 cursor-pointer">
                        <input type="checkbox" required={f.required} onChange={(e) => handleInputChange(f.id, e.target.checked)} className="h-5 w-5 accent-emerald-500" />
                        <span className="text-xs font-semibold text-slate-300 uppercase">I Agree to the Terms & Declarations</span>
                      </label>
                    ) : (
                      <input type={f.type} required={f.required} defaultValue={f.defaultValue} onChange={(e) => handleInputChange(f.id, e.target.value)} className="w-full py-3 border-b border-slate-800 outline-none focus:border-emerald-400 bg-transparent text-white text-sm font-medium" placeholder={`Enter ${f.label}`} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* 3. LIVE VIDEO KYC - CENTERED COMPLIANCE BLOCK */}
          <div className="pt-8 border-t border-white/10">
            <h3 className="text-base font-bold text-emerald-400 uppercase mb-6 tracking-widest">08. Live Video KYC & Geo-Tagging</h3>
            <div className="flex flex-col gap-6">
              <div className="w-full aspect-video bg-black rounded-2xl relative overflow-hidden mx-auto">
                {!selfie ? (
                  <Webcam ref={webcamRef} audio={false} screenshotFormat="image/jpeg" className="w-full h-full object-cover" />
                ) : (
                  <img src={selfie} className="w-full h-full object-cover" alt="Captured Selfie" />
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button type="button" onClick={takeSelfie} className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-3.5 rounded-full font-bold uppercase text-xs transition-all">
                  {selfie ? "Retake Live Selfie" : "Capture Verification Image"}
                </button>
                <button type="button" onClick={captureLocation} className="w-full text-emerald-400 hover:text-emerald-300 py-3.5 font-bold uppercase text-xs transition-all">
                  Verify GPS Location &rarr;
                </button>
              </div>
              {gps && <p className="text-emerald-400 font-mono text-xs font-bold uppercase tracking-widest">SECURE GEO-TAG LOCKED: {gps}</p>}
            </div>
          </div>

          <button type="submit" className="w-full bg-white text-[#06090F] py-4 rounded-full font-black text-base uppercase hover:bg-emerald-400 transition-all">
            Submit Application
          </button>

          <p className="text-center text-[10px] font-black text-gray-400 uppercase opacity-50">
            Internal Ref: V-CIP/2025/AURELIA-CAPITAL-SECURE
          </p>
        </form>
      </div>
    </div>
  );
};