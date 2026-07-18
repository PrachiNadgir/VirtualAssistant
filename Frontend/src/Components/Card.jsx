import { useContext } from "react";
import { motion } from "framer-motion";
import { userDataContext } from "../Context/userContext";

const MotionButton = motion.button;

const Card = ({ image }) => {
  const {
    setSelectedImage,
    setBackendImage,
    setFrontendImage,
    selectedImage
  } = useContext(userDataContext);

  const active = selectedImage === image;

  return (
    <MotionButton
      type="button"
      whileHover={{ y: -5, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`relative h-[210px] overflow-hidden rounded-[22px] border bg-white/5 ${
        active ? "border-[#52C6FF] shadow-[0_0_34px_rgba(82,198,255,0.35)]" : "border-white/10"
      }`}
      onClick={() => {
        setSelectedImage(image);
        setBackendImage(null);
        setFrontendImage(null);
      }}
      aria-label="Select assistant image"
    >
      <img src={image} className="h-full w-full object-cover" alt="Assistant avatar option" />
      <span className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent" />
      {active && <span className="absolute right-3 top-3 h-3 w-3 rounded-full bg-[#42F5A7] shadow-[0_0_18px_#42F5A7]" />}
    </MotionButton>
  );
};

export default Card;


