const CategoryCard = ({ title, icon: Icon, onClick }) => {
  return (
    <div
      onClick={onClick}
      className="
      h-[84px] sm:h-[99px]
      bg-[#272727]
      border
      border-[rgba(255,255,255,0.2)]
      rounded-[10px]
      px-1.5
      gap-1
      flex
      flex-col
      justify-center
      items-center
      cursor-pointer
      shadow-[2px_2px_3px_rgba(0,0,0,0.5)]
      "
    >
      <Icon className="text-white mb-0.5 h-[36px] w-[36px] sm:h-[45px] sm:w-[45px]" />

      <p
        translate="no"
        className="
        text-[11px] sm:text-[13.5px]
        font-bold
        leading-tight sm:leading-[22px]
        uppercase
        text-white
        tracking-wide
        text-center
        truncate
        max-w-full
        "
      >
        {title}
      </p>
    </div>
  );
};

export default CategoryCard;
