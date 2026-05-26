import { useRef, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { IoArrowBackOutline, IoCloudUploadSharp } from "react-icons/io5";
import Card from "../Components/Card";
import {
  userDataContext
} from "../Context/userContext";

import image1 from "../assets/img1.jpg";
import image2 from "../assets/img2.png";
import image3 from "../assets/img3.jpg";
import image4 from "../assets/img4.jpg";
import image5 from "../assets/img5.avif";
import image6 from "../assets/img6.avif";
import image7 from "../assets/img7.avif";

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

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setBackendImage(file);
    setFrontendImage(URL.createObjectURL(file));
    setSelectedImage("input");
  };

  return (
    <div className="w-full min-h-screen bg-black text-white flex flex-col items-center p-6">
      <IoArrowBackOutline
        className="absolute top-5 left-5 cursor-pointer"
        onClick={() => navigate("/")}
      />

      <h1 className="mb-6 text-xl">Choose Assistant Image</h1>

      <div className="flex flex-wrap gap-4 justify-center">
        {[image1,image2,image3,image4,image5,image6,image7].map((img,i)=>(
          <Card key={i} image={img} />
        ))}

        <div
          className="w-[120px] h-[200px] border flex items-center justify-center cursor-pointer"
          onClick={() => inputImage.current.click()}
        >
          {!FrontendImage
            ? <IoCloudUploadSharp size={30} />
            : <img src={FrontendImage} className="w-full h-full object-cover" />
          }
        </div>

        <input
          type="file"
          accept="image/*"
          hidden
          ref={inputImage}
          onChange={handleImage}
        />
      </div>

      {selectedImage && (
        <button
          className="mt-6 px-6 py-2 bg-white text-black rounded"
          onClick={() => navigate("/customize1")}
        >
          Next
        </button>
      )}
    </div>
  );
};

export default Customize;
