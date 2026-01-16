import { useContext } from "react";
import { userDataContext } from "../Context/userContext";

const Card = ({ image }) => {
  const {
    setSelectedImage,
    setBackendImage,
    setFrontendImage,
    selectedImage
  } = useContext(userDataContext);

  return (
    <div
      className={`w-[120px] h-[200px] border cursor-pointer ${
        selectedImage === image ? "border-white" : ""
      }`}
      onClick={() => {
        setSelectedImage(image);
        setBackendImage(null);
        setFrontendImage(null);
      }}
    >
      <img src={image} className="w-full h-full object-cover" />
    </div>
  );
};

export default Card;
