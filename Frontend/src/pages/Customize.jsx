import { useRef, useContext } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { IoArrowBackOutline, IoCloudUploadSharp } from "react-icons/io5";
import Card from "../Components/Card";
import { userDataContext } from "../Context/userContext";

import image1 from "../assets/img1.jpg";
import image2 from "../assets/img2.png";
import image3 from "../assets/img3.jpg";
import image4 from "../assets/img4.jpg";
import image5 from "../assets/img5.avif";
import image6 from "../assets/img6.avif";
import image7 from "../assets/img7.avif";

const MotionDiv = motion.div;
const MotionButton = motion.button;

const Customize = () => {
  const navigate = useNavigate();
  const {
    FrontendImage,
    setFrontendImage,
    setBackendImage,
    selectedImage,
    setSelectedImage
  } = useContext(userDataContext);

  const inputImage = useRef();
  const avatars = [image1, image2, image3, image4, image5, image6, image7];

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setBackendImage(file);
    setFrontendImage(URL.createObjectURL(file));
    setSelectedImage("input");
  };

  return (
    <div className="setup-shell text-white">
      <button
        className="absolute left-6 top-6 rounded-2xl border border-white/10 bg-white/5 p-3 text-xl backdrop-blur"
        onClick={() => navigate("/")}
        aria-label="Back"
      >
        <IoArrowBackOutline />
      </button>

      <MotionDiv
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex w-full max-w-6xl flex-col items-center gap-8"
      >
        <div className="setup-card text-center">
          <p className="mb-3 text-sm uppercase tracking-[0.16em] text-[#95A3C2]">Interviewer avatar</p>
          <h1>Choose your <span>interviewer persona</span></h1>
          <p className="text-[#95A3C2]">Select a visual identity for the mock interview experience.</p>
        </div>

        <div className="setup-grid">
          {avatars.map((img) => <Card key={img} image={img} />)}

          <MotionButton
            type="button"
            whileHover={{ y: -5, scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className={`relative h-[210px] overflow-hidden rounded-[22px] border bg-white/5 ${
              selectedImage === "input" ? "border-[#52C6FF] shadow-[0_0_34px_rgba(82,198,255,0.35)]" : "border-white/10"
            }`}
            onClick={() => inputImage.current.click()}
          >
            {!FrontendImage ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-[#95A3C2]">
                <IoCloudUploadSharp size={34} />
                <span>Upload</span>
              </div>
            ) : (
              <img src={FrontendImage} className="h-full w-full object-cover" alt="Uploaded interviewer avatar" />
            )}
          </MotionButton>

          <input
            type="file"
            accept="image/*"
            hidden
            ref={inputImage}
            onChange={handleImage}
          />
        </div>

        {selectedImage && (
          <MotionButton
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="setup-primary"
            onClick={() => navigate("/customize1")}
          >
            Continue
          </MotionButton>
        )}
      </MotionDiv>
    </div>
  );
};

export default Customize;
