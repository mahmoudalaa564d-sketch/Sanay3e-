import { useState, useRef, useEffect } from "react";

import {
  FormProvider,
  useForm,
} from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import {
  serviceRequestSchema,
  type ServiceRequestFormData,
} from "../component/ServiceRequestSchema";

import { useCreateOrder } from "../hooks/useCreateRequest";

import ServiceDetailsStep from "../component/ServiceDetailsStep";
import AddressStep from "../component/AddressStep";
import AppointmentStep from "../component/AppointmentStep";

import { useGetSpecialties } from "../hooks/useGetSpecialties";

const steps = [
  "تفاصيل الخدمة",
  "العنوان والموعد والموقع",
];

const CreateServiceRequestPage = () => {
  const [currentStep, setCurrentStep] = useState(0);

  // منع تكرار الانتقال بين الخطوات
  const isNavigatingRef = useRef(false);

  // منع إرسال الطلب أكثر من مرة
  const isSubmittingRef = useRef(false);

  const methods = useForm<ServiceRequestFormData>({
    resolver: zodResolver(serviceRequestSchema),
    mode: "onTouched",

    defaultValues: {
      specialtyId: 0,
      serviceTypeName: "",
      problemDescription: "",
      additionalNotes: "",

      addressTitle: "",
      governorate: "",
      city: "",
      district: "",
      street: "",
      buildingNumber: "",
      floorNumber: "",
      apartmentNumber: "",
      landmark: "",

      isAsSoonAsPossible: true,
      scheduledAtUtc: null,

      latitude: null,
      longitude: null,
    },
  });

  const { handleSubmit, trigger } = methods;

  const {
    data: specialties = [],
    isLoading: specialtiesLoading,
  } = useGetSpecialties();

  const {
    mutate: createOrder,
    isPending,
    isSuccess,
    isError,
    error,
    reset,
  } = useCreateOrder();

  // إعادة ضبط حالة الإرسال عند فتح الصفحة
  useEffect(() => {
    reset();
    isSubmittingRef.current = false;
  }, [reset]);

  // الحقول الخاصة بكل خطوة
  const stepFields = [
    [
      "specialtyId",
      "serviceTypeName",
      "problemDescription",
      "additionalNotes",
    ],
    [
      "addressTitle",
      "governorate",
      "city",
      "district",
      "street",
      "buildingNumber",
      "floorNumber",
      "apartmentNumber",
      "landmark",
      "isAsSoonAsPossible",
      "scheduledAtUtc",
      "latitude",
      "longitude",
    ],
  ] as const;

  // الانتقال للخطوة التالية
  const handleNext = async () => {
    if (isNavigatingRef.current) return;

    if (currentStep >= steps.length - 1) return;

    isNavigatingRef.current = true;

    try {
      const isValid = await trigger(stepFields[currentStep]);

      if (!isValid) return;

      setCurrentStep((prev) => prev + 1);

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } finally {
      isNavigatingRef.current = false;
    }
  };

  // الرجوع للخطوة السابقة
  const handlePrevious = () => {
    if (isNavigatingRef.current || isPending) return;

    setCurrentStep((prev) => Math.max(0, prev - 1));

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // إرسال الطلب
  const onSubmit = (data: ServiceRequestFormData) => {
    console.count("ON SUBMIT CALLED");

    if (isSubmittingRef.current) {
      console.log("SUBMISSION BLOCKED");
      return;
    }

    isSubmittingRef.current = true;

    reset();

    createOrder(
      {
        ...data,

        scheduledAtUtc: data.isAsSoonAsPossible
          ? null
          : data.scheduledAtUtc
            ? new Date(data.scheduledAtUtc).toISOString()
            : null,
      },
      {
        onSuccess: () => {
          console.log("ORDER CREATED SUCCESSFULLY");
        },

        onError: () => {
          console.log("ORDER CREATION FAILED");

          // السماح بإعادة المحاولة عند حدوث خطأ
          isSubmittingRef.current = false;
        },
      }
    );
  };

  return (
    <FormProvider {...methods}>
      <div
        dir="rtl"
        className="min-h-screen bg-gray-50 px-4 py-8 md:px-8"
      >
        <div className="mx-auto max-w-4xl">

          {/* Header */}
          <div className="mb-8">
            <h1 className="text-2xl font-bold text-gray-800 md:text-3xl">
              إنشاء طلب خدمة
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              أكمل الخطوات التالية للعثور على الفني المناسب.
            </p>
          </div>

          {/* Progress */}
          <div className="mb-6 flex items-center gap-3">
            {steps.map((step, index) => (
              <div
                key={step}
                className={`flex-1 rounded-lg p-3 text-center text-sm font-semibold ${
                  currentStep === index
                    ? "bg-[#0966C1] text-white"
                    : currentStep > index
                      ? "bg-blue-100 text-[#0966C1]"
                      : "bg-white text-gray-400"
                }`}
              >
                {index + 1}. {step}
              </div>
            ))}
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="rounded-2xl border border-gray-200 bg-white p-5 md:p-7">

              {/* Step 1: Service Details */}
              {currentStep === 0 && (
                <ServiceDetailsStep
                  specialties={specialties}
                  isLoading={specialtiesLoading}
                />
              )}

              {/* Step 2: Address + Appointment */}
              {currentStep === 1 && (
                <>
                  <AddressStep />

                  <div className="my-8 border-t border-gray-200" />

                  <AppointmentStep />
                </>
              )}

              {/* Navigation */}
              <div className="mt-8 flex items-center justify-between border-t pt-5">

                <button
                  type="button"
                  onClick={handlePrevious}
                  disabled={
                    currentStep === 0 ||
                    isPending ||
                    isNavigatingRef.current
                  }
                  className="rounded-lg border px-6 py-3 font-semibold text-gray-600 disabled:opacity-30"
                >
                  السابق
                </button>

                {currentStep < steps.length - 1 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={isNavigatingRef.current}
                    className="rounded-lg bg-[#0966C1] px-6 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    التالي ←
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isPending || isSuccess}
                    className="rounded-lg bg-[#0966C1] px-6 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isPending
                      ? "جاري الإرسال..."
                      : isSuccess
                        ? "تم إرسال الطلب"
                        : "إرسال الطلب"}
                  </button>
                )}

              </div>

              {/* Error */}
              {isError && (
                <p className="mt-4 text-sm text-red-600">
                  {error instanceof Error
                    ? error.message
                    : "حدث خطأ أثناء إرسال الطلب"}
                </p>
              )}

              {/* Success */}
              {isSuccess && (
                <p className="mt-4 text-sm text-green-600">
                  تم إرسال طلبك بنجاح.
                </p>
              )}

            </div>
          </form>

        </div>
      </div>
    </FormProvider>
  );
};

export default CreateServiceRequestPage;