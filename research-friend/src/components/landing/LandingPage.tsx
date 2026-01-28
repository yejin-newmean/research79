import {
  Microscope,
  Upload,
  BarChart3,
  FileText,
  Clock,
  MessageCircle,
  Frown,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Zap,
  Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { FileUpload } from '../upload/FileUpload';

interface LandingPageProps {
  onStart: () => void;
}

export function LandingPage({ onStart }: LandingPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-white/80 backdrop-blur-sm border-b border-gray-100 flex items-center justify-between px-6 z-50">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <Microscope className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-lg font-bold text-gray-900">연구친구</h1>
        </div>
        <button
          onClick={onStart}
          className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          시작하기
        </button>
      </header>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <p className="inline-block px-4 py-1.5 bg-blue-50 text-blue-600 rounded-full text-sm font-medium mb-6">
            설문 데이터 자동 분석 도구
          </p>
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6 leading-tight tracking-tight">
            설문 분석,
            <br />
            <span className="text-blue-600">파일 하나면 끝.</span>
          </h2>
          <p className="text-lg md:text-xl text-gray-500 mb-10 max-w-2xl mx-auto leading-relaxed">
            SPSS도, Python도, 통계 지식도 필요 없습니다.
            <br />
            엑셀만 올리면 논문에 바로 쓸 수 있는 분석 결과가 나옵니다.
          </p>

          {/* 파일 업로드 영역 */}
          <div className="max-w-xl mx-auto mb-8">
            <FileUpload />
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="#how-it-works"
              className="px-8 py-4 bg-gray-100 text-gray-700 rounded-xl text-lg font-semibold hover:bg-gray-200 transition-colors"
            >
              어떻게 작동하나요?
            </a>
          </div>
          <p className="mt-4 text-sm text-gray-400">
            회원가입 없이 바로 시작 · 모든 분석 기능 체험 가능
          </p>
        </div>
      </section>

      {/* Pain Points Section */}
      <section className="py-24 px-6 bg-gray-50">
        <div className="max-w-5xl mx-auto">
          <p className="text-center text-blue-600 font-medium text-sm mb-3">
            혹시 이런 경험
          </p>
          <h3 className="text-2xl md:text-3xl font-bold text-center text-gray-900 mb-14 tracking-tight">
            통계 앞에서 막막했던 적,
            <br />
            있으시죠?
          </h3>
          <div className="grid md:grid-cols-2 gap-6">
            <PainPointCard
              number="01"
              title="통계 프로그램 앞에서 막막한 순간"
              description="SPSS는 메뉴가 너무 많고, R은 코딩을 알아야 하고. 유튜브를 따라해도 돌아서면 까먹게 돼요."
            />
            <PainPointCard
              number="02"
              title="결과는 나왔는데, 해석을 모르겠는 순간"
              description="p-value가 0.03이면 유의한 건가요? 이 결과를 논문에 뭐라고 써야 하죠?"
            />
            <PainPointCard
              number="03"
              title="외주 견적을 보고 놀란 순간"
              description="간단한 분석 하나에 30만원. 논문 전체를 맡기면 200만원이 넘어요."
            />
            <PainPointCard
              number="04"
              title="데이터 확인에만 하루가 걸리는 순간"
              description="변수가 몇 개인지, 결측치는 어디 있는지. 하나하나 눈으로 확인하다 보면 하루가 가요."
            />
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section id="how-it-works" className="py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <p className="text-center text-blue-600 font-medium text-sm mb-3">
            사용 방법
          </p>
          <h3 className="text-2xl md:text-3xl font-bold text-center text-gray-900 mb-4 tracking-tight">
            세 단계면 충분합니다.
          </h3>
          <p className="text-center text-gray-500 mb-16">
            복잡한 설정도, 사전 지식도 필요 없어요.
          </p>

          <div className="grid md:grid-cols-3 gap-6 md:gap-4">
            <StepCard
              step={1}
              icon={<Upload className="w-6 h-6" />}
              title="파일 업로드"
              description="구글폼, 네이버폼 결과 파일을 그대로 올리세요. xlsx, csv 모두 가능합니다."
            />
            <StepCard
              step={2}
              icon={<BarChart3 className="w-6 h-6" />}
              title="분석 선택"
              description="t-test, ANOVA, 상관분석, 회귀분석 등 원하는 분석을 클릭하세요."
            />
            <StepCard
              step={3}
              icon={<FileText className="w-6 h-6" />}
              title="결과 확인"
              description="논문에 바로 붙여넣을 수 있는 결과표와 해석 가이드를 받으세요."
            />
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-24 px-6 bg-gray-50">
        <div className="max-w-5xl mx-auto">
          <p className="text-center text-blue-600 font-medium text-sm mb-3">
            주요 기능
          </p>
          <h3 className="text-2xl md:text-3xl font-bold text-center text-gray-900 mb-4 tracking-tight">
            연구에만 집중하세요.
          </h3>
          <p className="text-center text-gray-500 mb-16">
            복잡한 통계 처리는 맡겨주세요.
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            <FeatureCard
              icon={<Sparkles className="w-6 h-6" />}
              title="올리기만 하세요"
              description="데이터 코딩, 변수 변환, 역코딩까지 자동으로 처리합니다. 손댈 것 하나 없어요."
            />
            <FeatureCard
              icon={<BarChart3 className="w-6 h-6" />}
              title="클릭 한 번에 분석 완료"
              description="t-test, ANOVA, 상관분석, 회귀분석, 교차분석까지. 버튼 하나로 결과 확인."
            />
            <FeatureCard
              icon={<FileText className="w-6 h-6" />}
              title="논문에 바로 복사"
              description="깔끔한 결과표와 차트를 제공합니다. 복사해서 논문에 바로 붙여넣으세요."
            />
            <FeatureCard
              icon={<Zap className="w-6 h-6" />}
              title="설치 없이, 브라우저에서"
              description="SPSS 라이선스도, 프로그램 설치도 필요 없습니다. 브라우저만 있으면 돼요."
            />
            <FeatureCard
              icon={<Clock className="w-6 h-6" />}
              title="기다림 없이, 즉시 결과"
              description="SPSS를 배우는 데 걸리는 2주가 아닌, 단 몇 분이면 분석이 끝납니다."
            />
            <FeatureCard
              icon={<MessageCircle className="w-6 h-6" />}
              title="결과 해석까지"
              description="p-value가 뭔지 몰라도 괜찮아요. 각 결과가 무엇을 의미하는지 쉽게 설명해드려요."
            />
          </div>
        </div>
      </section>

      {/* Before/After Section */}
      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <p className="text-center text-blue-600 font-medium text-sm mb-3">
            비교
          </p>
          <h3 className="text-2xl md:text-3xl font-bold text-center text-gray-900 mb-14 tracking-tight">
            연구친구 사용 전과 후
          </h3>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-white rounded-2xl p-8 border border-gray-200">
              <div className="flex items-center gap-2 mb-6">
                <Frown className="w-6 h-6 text-gray-400" />
                <span className="text-lg font-semibold text-gray-400">Before</span>
              </div>
              <ul className="space-y-4">
                <BeforeItem text="SPSS 설치하고 학습하는 데만 2주" />
                <BeforeItem text="결과표 해석하려고 논문 10편 찾아봄" />
                <BeforeItem text="통계 외주 30~200만원 지출" />
                <BeforeItem text="교수님 답장 기다리며 마감 임박" />
                <BeforeItem text="어떤 분석을 해야 할지부터 막막" />
              </ul>
            </div>
            <div className="bg-blue-600 rounded-2xl p-8 text-white">
              <div className="flex items-center gap-2 mb-6">
                <Microscope className="w-6 h-6 text-blue-200" />
                <span className="text-lg font-semibold text-blue-100">After</span>
              </div>
              <ul className="space-y-4">
                <AfterItem text="파일 업로드하고 바로 첫 분석 완료" />
                <AfterItem text="결과와 함께 해석 가이드 바로 확인" />
                <AfterItem text="데이터 1건당 49,000원으로 모든 분석" />
                <AfterItem text="언제든 내가 원할 때 즉시 분석" />
                <AfterItem text="분석 유형별 명확한 안내 제공" />
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof Section */}
      <section className="py-24 px-6 bg-gray-50">
        <div className="max-w-5xl mx-auto">
          <p className="text-center text-blue-600 font-medium text-sm mb-3">
            사용 후기
          </p>
          <h3 className="text-2xl md:text-3xl font-bold text-center text-gray-900 mb-14 tracking-tight">
            먼저 사용해본 연구자들의 이야기
          </h3>
          <div className="grid md:grid-cols-3 gap-6">
            <TestimonialCard
              quote="SPSS 강의 3개 듣다 포기했는데, 여기서 10분 만에 첫 분석을 끝냈어요. 완전 신세계."
              author="교육학 석사과정"
            />
            <TestimonialCard
              quote="외주 견적 보고 막막했는데, 이 가격에 직접 분석할 수 있다니. 대학원생 필수 툴이에요."
              author="사회복지학 석사과정"
            />
            <TestimonialCard
              quote="결과표가 깔끔하게 나와서 논문에 바로 넣었더니 교수님이 잘 정리했다고 하셨어요."
              author="심리학 박사과정"
            />
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-center text-blue-600 font-medium text-sm mb-3">
            가격 안내
          </p>
          <h3 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4 tracking-tight">
            데이터 1건당 49,000원으로
            <br />
            모든 분석을 직접 하세요.
          </h3>
          <p className="text-gray-500 mb-14">
            먼저 무료로 체험하고, 마음에 들면 결제하세요.
          </p>
          <div className="grid md:grid-cols-2 gap-8 max-w-3xl mx-auto">
            <div className="bg-white rounded-2xl p-8 border border-gray-200 text-left">
              <div className="text-sm font-medium text-gray-400 mb-2">일반 통계 외주</div>
              <div className="text-3xl font-bold text-gray-900 mb-6">
                30~90만원
                <span className="text-base font-normal text-gray-400"> / 1회</span>
              </div>
              <ul className="space-y-3 text-gray-500">
                <li className="flex items-start gap-2.5">
                  <span className="text-gray-300 mt-0.5">—</span>
                  분석 결과까지 3~7일 소요
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-gray-300 mt-0.5">—</span>
                  수정 요청 시 추가 비용
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-gray-300 mt-0.5">—</span>
                  분석 과정 이해 어려움
                </li>
              </ul>
            </div>
            <div className="bg-blue-600 rounded-2xl p-8 text-left text-white relative overflow-hidden">
              <div className="absolute top-4 right-4 px-3 py-1 bg-white/20 text-white text-xs font-bold rounded-full backdrop-blur-sm">
                추천
              </div>
              <div className="text-sm font-medium text-blue-200 mb-2">연구친구</div>
              <div className="text-3xl font-bold mb-6">
                ₩49,000
                <span className="text-base font-normal text-blue-200"> / 건</span>
              </div>
              <ul className="space-y-3 text-blue-100">
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-blue-200 flex-shrink-0" />
                  해당 데이터의 모든 분석 포함
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-blue-200 flex-shrink-0" />
                  즉시 결과 확인
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-blue-200 flex-shrink-0" />
                  전체 데이터로 분석
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="w-4 h-4 text-blue-200 flex-shrink-0" />
                  데이터 안전하게 보관
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-24 px-6 bg-gray-50">
        <div className="max-w-3xl mx-auto">
          <p className="text-center text-blue-600 font-medium text-sm mb-3">
            자주 묻는 질문
          </p>
          <h3 className="text-2xl md:text-3xl font-bold text-center text-gray-900 mb-14 tracking-tight">
            궁금한 점이 있으신가요?
          </h3>
          <div className="space-y-3">
            <FaqItem
              question="정말 통계를 하나도 몰라도 사용할 수 있나요?"
              answer="네. 분석 유형을 선택하면 어떤 변수를 넣어야 하는지 안내해드리고, 결과도 한국어로 쉽게 해석해드립니다. 통계 지식이 전혀 없어도 괜찮아요."
              isOpen={openFaq === 0}
              onToggle={() => setOpenFaq(openFaq === 0 ? null : 0)}
            />
            <FaqItem
              question="어떤 분석을 할 수 있나요?"
              answer="기술통계, t-test, ANOVA, 상관분석, 회귀분석, 교차분석 등 설문 연구에 필요한 주요 분석을 모두 지원합니다. 새로운 분석 기능도 계속 추가되고 있어요."
              isOpen={openFaq === 1}
              onToggle={() => setOpenFaq(openFaq === 1 ? null : 1)}
            />
            <FaqItem
              question="무료로 어디까지 사용할 수 있나요?"
              answer="모든 분석 기능을 무료로 체험할 수 있습니다. 체험 후 마음에 드시면 결제하고 전체 데이터로 정확한 분석 결과를 확인하세요."
              isOpen={openFaq === 2}
              onToggle={() => setOpenFaq(openFaq === 2 ? null : 2)}
            />
            <FaqItem
              question="제 데이터가 안전하게 보호되나요?"
              answer="업로드된 데이터는 암호화되어 안전하게 보관되며, 제3자와 절대 공유되지 않습니다. 원하시면 언제든 삭제할 수 있어요."
              isOpen={openFaq === 3}
              onToggle={() => setOpenFaq(openFaq === 3 ? null : 3)}
            />
            <FaqItem
              question="어떤 파일 형식을 지원하나요?"
              answer="xlsx, csv 파일을 지원합니다. 구글폼이나 네이버폼에서 다운로드한 파일을 별도 가공 없이 그대로 올리시면 됩니다."
              isOpen={openFaq === 4}
              onToggle={() => setOpenFaq(openFaq === 4 ? null : 4)}
            />
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-24 px-6 bg-blue-600">
        <div className="max-w-4xl mx-auto text-center text-white">
          <h3 className="text-2xl md:text-3xl font-bold mb-4 tracking-tight">
            논문 마감,
            <br />
            더 이상 통계 때문에 미루지 마세요.
          </h3>
          <p className="text-blue-100 text-lg mb-10 leading-relaxed">
            파일 하나만 올려보세요.
            <br />
            몇 분이면 결과를 확인할 수 있습니다.
          </p>
          <button
            onClick={onStart}
            className="px-8 py-4 bg-white text-blue-600 rounded-xl text-lg font-semibold hover:bg-blue-50 transition-colors inline-flex items-center gap-2"
          >
            무료로 시작하기
            <ArrowRight className="w-5 h-5" />
          </button>
          <p className="mt-4 text-sm text-blue-200">
            회원가입 없이 바로 시작
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 bg-[#333333] text-gray-400">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Microscope className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="text-white font-bold">연구친구</div>
                <div className="text-sm">복잡한 통계, 친구처럼 쉽게</div>
              </div>
            </div>
            <div className="flex items-center gap-6 text-sm">
              <a href="#" className="hover:text-white transition-colors">이용약관</a>
              <a href="#" className="hover:text-white transition-colors">개인정보처리방침</a>
              <a href="#" className="hover:text-white transition-colors">문의하기</a>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-gray-700 text-center text-sm">
            © 2025 연구친구. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}

// Sub Components

function PainPointCard({ number, title, description }: { number: string; title: string; description: string }) {
  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-200 hover:border-gray-300 hover:shadow-lg transition-all">
      <span className="text-sm font-bold text-blue-600 mb-3 block">{number}</span>
      <h4 className="text-lg font-semibold text-gray-900 mb-2">{title}</h4>
      <p className="text-gray-500 leading-relaxed">{description}</p>
    </div>
  );
}

function StepCard({ step, icon, title, description }: { step: number; icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="relative text-center">
      {step > 1 && (
        <div className="hidden md:block absolute -left-2 top-10 text-gray-300">
          <ChevronRight className="w-4 h-4" />
        </div>
      )}
      <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center text-white mx-auto mb-4">
        {icon}
      </div>
      <div className="text-xs font-bold text-blue-600 mb-1">STEP {step}</div>
      <h4 className="text-lg font-semibold text-gray-900 mb-2">{title}</h4>
      <p className="text-gray-500 text-sm leading-relaxed">{description}</p>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="bg-white rounded-2xl p-6 hover:shadow-md transition-shadow">
      <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 mb-4">
        {icon}
      </div>
      <h4 className="text-lg font-semibold text-gray-900 mb-2">{title}</h4>
      <p className="text-gray-500 leading-relaxed">{description}</p>
    </div>
  );
}

function BeforeItem({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-3 text-gray-500">
      <span className="text-gray-300 mt-0.5">✕</span>
      {text}
    </li>
  );
}

function AfterItem({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-3 text-blue-100">
      <Check className="w-5 h-5 text-blue-200 mt-0.5 flex-shrink-0" />
      {text}
    </li>
  );
}

function TestimonialCard({ quote, author }: { quote: string; author: string }) {
  return (
    <div className="bg-white rounded-2xl p-6 border border-gray-100">
      <div className="flex items-center gap-1 text-yellow-400 mb-4 text-sm">
        {[...Array(5)].map((_, i) => (
          <span key={i}>★</span>
        ))}
      </div>
      <p className="text-gray-700 mb-4 leading-relaxed">"{quote}"</p>
      <p className="text-sm text-gray-400">— {author}</p>
    </div>
  );
}

function FaqItem({
  question,
  answer,
  isOpen,
  onToggle,
}: {
  question: string;
  answer: string;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-gray-50 transition-colors"
      >
        <span className="font-medium text-gray-900">{question}</span>
        <ChevronDown
          className={`w-5 h-5 text-gray-400 transition-transform flex-shrink-0 ml-4 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>
      {isOpen && (
        <div className="px-6 pb-4 text-gray-500 leading-relaxed">
          {answer}
        </div>
      )}
    </div>
  );
}
