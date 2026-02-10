import React, { useState, useRef, useCallback } from 'react';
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
  const [formData, setFormData] = useState<Record<string, any>>({});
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

  const handleInputChange = (id: string, value: any) => {
    setFormData(prev => ({ ...prev, [id]: value }));
  };

  /** 3. FINANCIAL COMPLIANCE GATES */
  const handleFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.idType === 'PAN Card' && (!formData.idNumber || formData.idNumber.length < 10)) {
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
    const summary = `TATA CAPITAL CERTIFIED KYC DATA\n\n` + 
      Object.entries(formData).map(([k, v]) => `${k.toUpperCase()}: ${v}`).join('\n');
    
    const blob = new Blob([summary], { type: 'text/plain' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `KYC_${formData.fullName || 'User'}_${Date.now()}.txt`;
    link.click();

    localStorage.setItem('kycStatus', 'COMPLETED');
    window.location.href = "http://localhost:5173"; 
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="bg-white p-12 rounded-none shadow-2xl max-w-xl w-full text-center border-t-8 border-orange-600">
          <h2 className="text-4xl font-black text-orange-600 mb-6 uppercase">Submission Successful</h2>
          <p className="text-gray-500 mb-10 font-bold">Your Digital KYC is now under AI review for loan processing.</p>
          <button onClick={downloadAndExit} className="w-full bg-orange-600 text-white py-5 rounded-none font-black text-xl hover:bg-orange-700 transition-all">
            Download Summary & Return
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fff7ed] py-16 px-6">
      {/* 4. SPACIOUS SINGLE COLUMN UI (max-w-4xl) */}
      <div className="max-w-4xl mx-auto bg-white rounded-none shadow-2xl border border-gray-200 overflow-hidden">
        <div className="bg-orange-600 p-12 text-white">
          <h1 className="text-4xl font-black uppercase tracking-widest">Digital KYC Portal</h1>
          <p className="text-orange-100 mt-2 font-bold opacity-90">RBI V-CIP COMPLIANT | SECURE ENCRYPTION</p>
        </div>

        <form onSubmit={handleFinalSubmit} className="p-12 space-y-16">
          {KYC_STAGES.filter(s => s.fields.length > 0).map((stage, idx) => (
            <div key={idx} className="space-y-8">
              <h3 className="text-xl font-black text-gray-800 uppercase border-l-8 border-orange-500 pl-6 tracking-tighter">
                {stage.title}
              </h3>
              <div className="grid grid-cols-1 gap-8">
                {stage.fields.map(f => (
                  <div key={f.id} className="space-y-2">
                    <label className="block text-xs font-black text-gray-500 uppercase tracking-widest">{f.label}</label>
                    {f.type === 'select' ? (
                      <select required={f.required} onChange={(e) => handleInputChange(f.id, e.target.value)} className="w-full p-5 rounded-none border-2 border-gray-200 outline-none focus:ring-2 focus:ring-orange-500 bg-white text-lg font-medium">
                        <option value="">Select Option...</option>
                        {f.options?.map(o => <option key={o} value={o}>{o}</option>)}
                      </select>
                    ) : f.type === 'checkbox' ? (
                      <div className="flex items-center gap-6 p-8 bg-gray-50 border border-gray-100 cursor-pointer">
                        <input type="checkbox" required={f.required} onChange={(e) => handleInputChange(f.id, e.target.checked)} className="h-6 w-6 accent-orange-600" />
                        <span className="text-xs font-bold text-gray-600 uppercase leading-loose">I Agree to the Terms & Declarations</span>
                      </div>
                    ) : (
                      <input type={f.type} required={f.required} defaultValue={f.defaultValue} onChange={(e) => handleInputChange(f.id, e.target.value)} className="w-full p-5 rounded-none border-2 border-gray-200 outline-none focus:ring-2 focus:ring-orange-500 bg-white text-lg font-medium" placeholder={`Enter ${f.label}`} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* 3. LIVE VIDEO KYC - CENTERED COMPLIANCE BLOCK */}
          <div className="bg-orange-50 p-10 border-2 border-orange-100">
            <h3 className="text-xl font-black text-orange-800 uppercase mb-10 tracking-widest text-center">08. Live Video KYC & Geo-Tagging</h3>
            <div className="flex flex-col gap-10">
              <div className="w-full aspect-video bg-black border-4 border-orange-600 shadow-2xl relative overflow-hidden mx-auto">
                {!selfie ? (
                  <Webcam ref={webcamRef} audio={false} screenshotFormat="image/jpeg" className="w-full h-full object-cover" />
                ) : (
                  <img src={selfie} className="w-full h-full object-cover" alt="Captured Selfie" />
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <button type="button" onClick={takeSelfie} className="w-full bg-orange-600 text-white py-5 font-black uppercase text-sm shadow-xl active:scale-95 transition-all">
                  {selfie ? "Retake Live Selfie" : "Capture Verification Image"}
                </button>
                <button type="button" onClick={captureLocation} className="w-full border-4 border-orange-600 text-orange-600 py-5 font-black uppercase text-sm hover:bg-orange-600 hover:text-white transition-all">
                  Verify GPS Location
                </button>
              </div>
              {gps && <p className="bg-green-600 text-white p-4 text-center font-mono text-xs font-bold uppercase tracking-widest">SECURE GEO-TAG LOCKED: {gps}</p>}
            </div>
          </div>

          <button type="submit" className="w-full bg-orange-600 text-white py-8 rounded-none font-black text-3xl uppercase shadow-2xl hover:bg-black transition-all transform hover:-translate-y-1 active:scale-[0.99]">
            Submit Application
          </button>

          <p className="text-center text-[10px] font-black text-gray-400 uppercase opacity-50">
            Internal Ref: V-CIP/2025/TATA-CAPITAL-SECURE |
          </p>
        </form>
      </div>
    </div>
  );
};