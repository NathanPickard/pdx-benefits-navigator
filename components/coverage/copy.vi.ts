import { COVERAGE_COPY, type CoverageCopy } from './copy';

/**
 * Vietnamese for every sentence in `COVERAGE_COPY`, with the same shape and
 * the same `{name}` values. Values that are not wording (the path, the program
 * ids, the acronyms, the file name) point at the English object. Terms follow
 * `lib/coverage/strings.vi.ts`. Sentences the person signs stay in the first
 * person ("Tôi ...").
 */

const CHILD_PROOF =
  'Giấy khai sinh của con tôi, hoặc hồ sơ của trường hay hồ sơ y tế cho thấy tuổi và địa chỉ của trẻ.';
const TREATMENT_PROOF = 'Thư từ chương trình điều trị của tôi cho biết tôi có tham gia.';
const TANF_LABEL =
  'Tôi nhận trợ cấp tiền mặt TANF, và tôi đang đáp ứng các quy định về việc làm của TANF (kế hoạch JOBS của tôi).';
const TANF_PROOF = 'Kế hoạch JOBS của tôi, và một hồ sơ cho thấy tôi đã tham gia.';
const DISABILITY_PAY_PROOF =
  'Thư quyết định trợ cấp (award letter) của tôi từ Sở An sinh Xã hội, VA, hoặc công ty bảo hiểm của tôi.';
const CARE_PROOF =
  'Giấy xác nhận của bác sĩ hoặc người quản lý chăm sóc của người đó, cho biết tôi là người chăm sóc họ.';

const letterGrounds: CoverageCopy['letterGrounds'] = {
  ohp_child: {
    label: 'Tôi là cha mẹ hoặc người chăm sóc của một trẻ từ {maxAge} tuổi trở xuống.',
    proof: CHILD_PROOF,
  },
  ohp_tribal: {
    label: 'Tôi là Người Mỹ Bản Địa hoặc Người Bản Địa Alaska.',
    proof:
      'Thẻ bộ lạc hoặc thư xác nhận ghi danh bộ lạc của tôi, hoặc thư từ phòng khám y tế dành cho người bản địa của tôi.',
  },
  ohp_veteran: {
    label: 'Tôi là cựu chiến binh. VA xếp hạng mức độ khuyết tật của tôi là toàn bộ.',
    proof: 'Thư về quyền lợi VA của tôi cho thấy mức xếp hạng toàn bộ (100%).',
  },
  ohp_treatment: {
    label: 'Tôi đang tham gia một chương trình điều trị cai nghiện ma túy hoặc rượu.',
    proof: TREATMENT_PROOF,
  },
  ohp_disability_benefits: {
    label: 'Tôi nhận SSI hoặc SSDI. Tôi xin được ghi nhận là được miễn trừ.',
    proof: 'Thư quyết định trợ cấp (award letter) của tôi từ Sở An sinh Xã hội.',
    mayApply: {
      label:
        'Tôi nhận trợ cấp khuyết tật. Tôi xin được ghi nhận là sức khỏe suy yếu về mặt y khoa (medically frail).',
      proof: 'Thư quyết định trợ cấp (award letter) của tôi từ VA hoặc công ty bảo hiểm của tôi.',
    },
  },
  ohp_tanf: {
    label: TANF_LABEL,
    proof: TANF_PROOF,
  },
  ohp_postpartum: {
    label: 'Tôi đã mang thai trong 12 tháng qua.',
    proof: 'Hồ sơ về việc sinh con, hoặc về ngày thai kỳ kết thúc.',
    mayApply: {
      label: 'Tôi đã mang thai trong 12 tháng qua. Xin vui lòng kiểm tra xem lúc đó tôi có OHP hay không.',
      proof: 'Hồ sơ về việc sinh con, hoặc về ngày thai kỳ kết thúc.',
    },
  },
  ohp_foster: {
    label:
      'Tôi ở trong hệ thống chăm sóc nuôi dưỡng (foster care) khi tôi tròn 18 tuổi. Lúc đó tôi có OHP hoặc Medicaid. Tôi dưới {underAge} tuổi.',
    proof: 'Một lá thư hoặc hồ sơ cho thấy tôi đã ở trong foster care lúc 18 tuổi.',
    mayApply: {
      label:
        'Tôi ở trong hệ thống chăm sóc nuôi dưỡng (foster care) khi tôi tròn 18 tuổi. Lúc đó tôi có OHP hoặc Medicaid. Tôi xin hỏi trường hợp miễn trừ này có còn áp dụng cho tôi ở tuổi {pageAge} hay không.',
      proof: 'Một lá thư hoặc hồ sơ cho thấy tôi đã ở trong foster care lúc 18 tuổi.',
    },
  },
  ohp_snap_work_rule: {
    label: 'Tôi nhận SNAP, và quy định về việc làm của SNAP áp dụng cho tôi.',
    proof: 'Thư thông báo SNAP mới nhất của tôi, và giấy tờ chứng minh số giờ mà tôi giữ cho SNAP.',
    mayApply: {
      label:
        'Tôi nhận SNAP. Nếu quy định về việc làm của SNAP áp dụng cho tôi, tôi xin được miễn trừ khỏi quy định về việc làm của OHP.',
      proof: 'Thư thông báo SNAP mới nhất của tôi.',
    },
  },
  ohp_health_condition: {
    label:
      'Tôi có vấn đề sức khỏe khiến việc làm việc hoặc các việc hằng ngày trở nên khó khăn. Tôi xin được ghi nhận là sức khỏe suy yếu về mặt y khoa (medically frail).',
    proof:
      'Giấy xác nhận của bác sĩ, y tá hoặc chuyên viên tư vấn của tôi, nêu rõ vấn đề sức khỏe của tôi và vấn đề đó hạn chế tôi như thế nào.',
  },
  ohp_care_disabled: {
    label: 'Tôi chăm sóc một người khuyết tật.',
    proof: CARE_PROOF,
  },
  snap_child: {
    label: 'Tôi chịu trách nhiệm chăm sóc một trẻ dưới {underAge} tuổi đang sống cùng tôi.',
    proof: CHILD_PROOF,
  },
  snap_unemployment: {
    label: 'Tôi nhận trợ cấp thất nghiệp.',
    proof: 'Thư quyết định trợ cấp thất nghiệp hoặc hồ sơ thanh toán của tôi.',
  },
  snap_tribal: {
    label: 'Tôi là thành viên đã ghi danh của một bộ lạc được liên bang công nhận, hoặc tôi là Người Bản Địa Alaska.',
    proof: 'Thẻ bộ lạc hoặc thư xác nhận ghi danh bộ lạc của tôi, hoặc một hồ sơ cho thấy tôi là Người Bản Địa Alaska.',
  },
  snap_disability_benefits: {
    label: 'Tôi nhận trợ cấp khuyết tật.',
    proof: DISABILITY_PAY_PROOF,
    mayApply: {
      label:
        'Tôi là cựu chiến binh có mức xếp hạng khuyết tật của VA. Tôi xin hỏi điều đó có giúp tôi được miễn trừ hay không.',
      proof: 'Thư về quyền lợi VA của tôi cho thấy mức xếp hạng và số tiền trợ cấp của tôi.',
    },
  },
  snap_student: {
    label: 'Tôi đang đi học hoặc tham gia đào tạo ít nhất nửa thời gian.',
    proof: 'Thư hoặc thời khóa biểu từ trường của tôi cho thấy tôi học ít nhất nửa thời gian.',
  },
  snap_treatment: {
    label: 'Tôi đang tham gia một chương trình điều trị cai nghiện ma túy hoặc rượu.',
    proof: TREATMENT_PROOF,
  },
  snap_tanf: {
    label: TANF_LABEL,
    proof: TANF_PROOF,
  },
  snap_tribal_ihs: {
    label: 'Tôi có thể nhận dịch vụ chăm sóc từ các dịch vụ y tế dành cho người bản địa (Indian health services).',
    proof: 'Thư từ phòng khám y tế dành cho người bản địa của tôi.',
  },
  snap_health_condition: {
    label: 'Tôi có vấn đề sức khỏe khiến việc làm việc trở nên khó khăn.',
    proof: 'Giấy xác nhận của bác sĩ, y tá hoặc chuyên viên tư vấn của tôi nói rằng tôi không thể làm việc.',
  },
  snap_care_disabled: {
    label: 'Tôi chăm sóc một người khuyết tật hoặc người bệnh rất nặng.',
    proof: CARE_PROOF,
  },
};

export const COVERAGE_COPY_VI: CoverageCopy = {
  path: COVERAGE_COPY.path,
  standingLine: 'Đây không phải là tư vấn pháp lý. ODHS và OHA là nơi quyết định.',
  programShort: COVERAGE_COPY.programShort,

  meta: {
    title: 'Giữ OHP và SNAP của quý vị: kiểm tra trong hai phút',
    description:
      'Có các quy định mới về việc làm áp dụng cho một số người lớn đang nhận Chương trình Bảo hiểm Y tế Oregon (OHP) và SNAP. Hãy trả lời vài câu hỏi để xem tình trạng của quý vị có vẻ như thế nào. Không cần khóa API, không cần đăng nhập, không lưu lại gì.',
  },

  entry: {
    landingTag: 'Quy định mới về việc làm',
    landing: 'Quý vị đang nhận OHP hoặc SNAP? Hãy xem các quy định mới về việc làm có áp dụng cho quý vị hay không.',
    needsKey:
      'Quý vị đang nhận OHP hoặc SNAP? Quý vị có thể kiểm tra các quy định mới về việc làm mà không cần khóa API.',
    link: 'Làm phần kiểm tra hai phút',
    footer: 'Giữ OHP hoặc SNAP của quý vị: kiểm tra các quy định mới về việc làm',
  },

  programIds: COVERAGE_COPY.programIds,

  footerNote:
    'Chỉ là ước tính. Đây không phải là tư vấn pháp lý. ODHS và OHA là nơi quyết định. Phần kiểm tra này chạy ngay trong trình duyệt của quý vị. Các câu trả lời của quý vị không được lưu lại, và không được gửi đi đâu cả.',

  backHome: 'Quay lại công cụ tìm trợ cấp',

  language: {
    choose: 'Chọn ngôn ngữ',
    notice:
      'Bản dịch này do AI thực hiện. Chưa có người bản ngữ nào kiểm tra bản dịch này. Nếu có điều gì không rõ, hãy đọc bản tiếng Anh. Bản tiếng Anh là bản để quý vị dựa vào.',
  },

  footer: {
    title: 'Điều hướng',
    home: 'Trang chủ',
    intake: 'Kiểm tra mọi chương trình',
    about: 'Giới thiệu',
  },

  intro: {
    eyebrow: 'Giữ bảo hiểm và trợ cấp của quý vị',
    title: 'Các quy định mới về việc làm có áp dụng cho quý vị không?',
    lead: 'Các quy định mới của liên bang về việc làm áp dụng cho một số người lớn đang nhận OHP hoặc SNAP. OHP là Oregon Health Plan (Chương trình Bảo hiểm Y tế Oregon). Các quy định này yêu cầu 80 giờ mỗi tháng làm việc, đi học, phục vụ cộng đồng, hoặc tham gia một chương trình việc làm. Những người lớn khác thì được miễn trừ. Hãy trả lời vài câu hỏi ngắn để xem tình trạng của quý vị có vẻ như thế nào.',
    pills: ['Khoảng 2 phút', 'Không cần đăng nhập, không cần khóa API', 'Không lưu lại gì'],
    points: [
      {
        title: 'Nhanh.',
        body: 'Quý vị xem từng câu hỏi một. Hầu hết mọi người làm xong trong khoảng hai phút.',
      },
      {
        title: 'Thông tin ở lại với quý vị.',
        body: 'Các câu trả lời của quý vị ở lại trên trang này, trên thiết bị của quý vị. Chúng tôi không lưu lại và không gửi đi đâu cả. Nếu quý vị tải lại hoặc đóng trang, các câu trả lời sẽ mất.',
      },
      {
        title: 'Đây là bước xem xét đầu tiên.',
        body: 'Đây không phải là tư vấn pháp lý. ODHS và OHA là nơi quyết định.',
      },
    ],
    start: 'Bắt đầu kiểm tra',
    who: 'Dành cho người lớn ở Oregon đang nhận OHP, SNAP, hoặc cả hai.',
  },

  question: {
    progress: 'Câu hỏi {n}',
    progressLimit: 'Nhiều nhất là {max} câu. Nhiều người làm xong sớm hơn.',
    progressLabel: 'Số câu hỏi đã trả lời',
    back: 'Quay lại',
    next: 'Tiếp theo',
    countyPlaceholder: 'Chọn một quận',
    suffix: {
      age: 'tuổi',
      youngestChildAge: 'tuổi',
      workHours: 'giờ mỗi tháng',
      workProgramHours: 'giờ mỗi tháng',
      volunteerHours: 'giờ mỗi tháng',
      monthlyEarnings: 'mỗi tháng',
      householdMonthlyIncome: 'mỗi tháng',
      earningsLast6Months: 'trong 6 tháng',
    },
    dollarSign: COVERAGE_COPY.question.dollarSign,
    stays: 'Các câu trả lời của quý vị chỉ ở lại trên trang này. Nếu quý vị tải lại hoặc đóng trang, các câu trả lời sẽ mất.',
    errors: {
      pickOne: 'Hãy chọn một câu trả lời để tiếp tục.',
      pickSome: 'Hãy chọn tất cả những điều phù hợp, hoặc chọn “Không có điều nào ở trên”.',
      number: 'Hãy nhập một con số, chỉ dùng chữ số.',
      separators: 'Hãy nhập một con số như 37.5 hoặc 1,200. Quý vị cũng có thể bỏ phần thập phân.',
      whole: 'Hãy nhập một số nguyên, không có dấu thập phân.',
      range: 'Hãy nhập một con số từ {min} đến {max}.',
      atLeast: 'Hãy nhập {min} hoặc lớn hơn.',
    },
  },

  result: {
    eyebrow: 'Kết quả của quý vị',
    title: 'Đây là tình trạng có vẻ đúng với quý vị.',
    kind: {
      not_applicable: 'Quy định có vẻ không áp dụng',
      exempt: 'Có vẻ được miễn trừ',
      meeting: 'Có vẻ đáp ứng quy định',
      short: 'Có vẻ chưa đáp ứng đủ',
      cannot_tell: 'Chưa thể biết',
    },
    kindVariants: {
      exempt_while_snap: 'Có vẻ được miễn trừ chỉ trong thời gian quý vị nhận SNAP',
      not_applicable_through: 'Có vẻ không áp dụng đến hết ngày {date}',
    },
    reasonMarks: {
      met: 'Có vẻ đã đáp ứng',
      unmet: 'Có vẻ chưa đáp ứng',
      unknown: 'Chưa biết',
      spare: 'Một cách khác. Quý vị không cần đến cách này.',
      turning_point: 'Nếu điều đó thay đổi',
    },
    startHere: 'Hãy bắt đầu ở đây. Kết quả OHP của quý vị tùy thuộc vào SNAP.',
    askWho: 'Hãy hỏi {agency}.',
    hoursSure: 'Số giờ chắc chắn được tính',
    certainty: {
      direct: 'Có vẻ áp dụng',
      may_apply: 'Cơ quan quyết định điều này',
      short_term: 'Chỉ kéo dài một thời gian ngắn',
    },
    hours: '{counted} trên {required} giờ mỗi tháng',
    hoursShort: 'Còn thiếu {short} giờ',
    ohpDates: {
      both: 'Quy định bắt đầu từ ngày {start}, nhưng Oregon cho biết đến hết ngày {through} sẽ không ai bị mất OHP vì quy định này.',
      startOnly: 'Quy định bắt đầu từ ngày {start}.',
      ended:
        'Oregon đã cho biết sẽ không ai bị mất OHP vì quy định này, nhưng chỉ đến hết ngày {through}. Ngày đó đã qua. Hãy hỏi ODHS xem bây giờ điều gì sẽ xảy ra.',
      sourceUpdated: 'Nguồn: oregon.gov, cập nhật ngày {date}',
      sourceRead: 'Nguồn: oregon.gov, đọc ngày {date}',
    },
    call: {
      ohp: 'Gọi Dịch vụ Khách hàng ONE:',
      snap: 'Gọi đường dây hỏi về quy định về việc làm của SNAP:',
    },
    both: 'Cho cả hai chương trình',
    detailsTitle: 'Thêm thông tin về {program}',
    sections: {
      next: 'Bước tiếp theo',
      why: 'Vì sao',
      possible: 'Những gì khác có thể áp dụng',
      options: 'Các cách để đáp ứng quy định',
      deciders: 'Điều gì sẽ giúp biết rõ kết quả',
      tell: 'Những điều khác cần báo cho {agency}',
      keep: 'Bằng chứng cần giữ',
      timing: 'Thời gian và thời hạn',
      caveats: 'Những điểm chưa xác định dứt khoát',
    },
    proofLabel: 'Bằng chứng:',
    askLabel: 'Việc cần làm:',
    notFinal: 'Chưa xác định dứt khoát',
    draft: {
      title: 'Các câu trích luật ở đây là bản nháp đang làm.',
      body: 'Chúng tôi chưa đối chiếu một số câu chữ này với văn bản chính thức. Mỗi câu trích có ghi “Chưa đối chiếu” đều có đường dẫn đến văn bản chính thức.',
    },
    change: 'Sửa câu trả lời của tôi',
    startOver: 'Làm lại từ đầu',
    notSaved:
      'Không có gì ở đây được lưu lại. Nếu quý vị tải lại hoặc đóng trang này, các câu trả lời và kết quả của quý vị sẽ mất. Hãy tải giấy tờ của quý vị xuống trước.',
    more: 'Quý vị muốn xem mình có thể nhận được những trợ giúp nào khác?',
    moreLink: 'Kiểm tra mọi chương trình',
  },

  rule: {
    summary: 'Quy định theo nguyên văn của luật',
    checked: 'Đã đối chiếu với văn bản chính thức vào ngày {date}.',
    unverifiedTag: 'Chưa đối chiếu',
    unverified: 'Chúng tôi chưa đối chiếu câu chữ này với văn bản chính thức.',
    notFinal: 'Chưa xác định dứt khoát.',
    source: 'Đọc văn bản chính thức',
    quotesInEnglish: 'Các câu trích từ luật và từ các trang của cơ quan được hiển thị bằng nguyên văn tiếng Anh.',
    newTab: '(mở trong thẻ mới)',
  },

  papers: {
    eyebrow: 'Mang theo',
    title: 'Giấy tờ để quý vị mang theo',
    lead: 'Mỗi giấy tờ được tạo thành tệp PDF ngay trên thiết bị của quý vị. Không có gì được gửi cho chúng tôi hoặc cho cơ quan.',
    inEnglish: 'Các giấy tờ này bằng tiếng Anh, vì nhân viên ODHS và OHA là người đọc chúng.',
    details: {
      legend: 'Thông tin của quý vị (không bắt buộc)',
      note: 'Những gì quý vị nhập ở đây chỉ được in trên giấy tờ của quý vị. Thông tin này không bao giờ rời khỏi thiết bị này, và sẽ mất khi quý vị tải lại hoặc đóng trang. Hãy để trống một ô nếu quý vị muốn có một dòng trống để tự điền bằng tay.',
      name: 'Tên của quý vị',
      caseNumber: 'Số hồ sơ hoặc số Oregon ID',
      more: 'Thêm ngày sinh, số điện thoại hoặc địa chỉ của quý vị',
      dateOfBirth: 'Ngày sinh',
      phone: 'Số điện thoại',
      address: 'Địa chỉ nhận thư',
      addressHint: 'Dùng một dòng cho tên đường và một dòng cho thành phố, tiểu bang và mã ZIP.',
    },
    letter: {
      title: 'Thư xin miễn trừ',
      body: 'Một lá thư cho cơ quan biết vì sao quý vị tin rằng quy định về việc làm không áp dụng cho quý vị. Thư đề nghị cơ quan quyết định.',
      reasons: 'Các lý do để ghi vào thư {program}',
      chooseReasons:
        'Hãy đánh dấu từng lý do quý vị muốn nêu. Hãy bỏ một lý do ra nếu quý vị không chắc lý do đó đúng với mình.',
      noReasons: 'Hãy đánh dấu ít nhất một lý do để tạo thư.',
      proofHelps: 'Bằng chứng hữu ích:',
      sendProof: 'Tôi sẽ gửi bằng chứng kèm theo thư',
      sendProofHint:
        'Khi đó thư sẽ liệt kê bằng chứng cho từng lý do. Hãy bỏ chọn ô này nếu quý vị chưa gửi bằng chứng.',
      citations: 'Thêm các điều luật trích dẫn vào thư',
      citationsChecked: 'Chúng tôi đã đối chiếu các điều luật này với văn bản chính thức vào ngày {date}.',
      citationsUnverified:
        'Chúng tôi chưa đối chiếu các điều luật trích dẫn này với văn bản chính thức. Chúng sẽ không có trong thư trừ khi quý vị thêm vào.',
      citationLabel: 'Luật hoặc quy định:',
      addressedTo: 'Thư {program} được gửi đến {org}.',
      addressedToAll: 'Mỗi lá thư được gửi đến {org}.',
      addresseeUnverified: 'Chúng tôi chưa xác nhận tên này. Hãy kiểm tra tên trên một lá thư của cơ quan.',
      howToSend: 'Các cách gửi thư được liệt kê trong phần “Việc cần làm tiếp theo”.',
      twoLetters: 'Quý vị nhận được một lá thư cho mỗi chương trình có lý do được đánh dấu, trong cùng một tệp.',
      button: 'Tạo thư xin miễn trừ của tôi',
      fileName: COVERAGE_COPY.papers.letter.fileName,
    },
    log: {
      title: 'Bảng ghi giờ',
      body: 'Một trang để ghi lại số giờ của quý vị trong một tháng. Hãy giữ trang này cùng với phiếu lương của quý vị.',
      month: 'Tháng',
      mode: 'Điền những gì',
      blank: 'Mẫu để trống',
      blankHint: 'Quý vị tự điền mọi thứ bằng tay.',
      prefilled: 'Điền sẵn những gì tôi đã cho biết',
      prefilledHint:
        'Thêm các chương trình của quý vị. Nếu chúng tôi biết khoản tiền lương cũng đáp ứng quy định, mẫu cũng thêm khoản đó.',
      prefilledPay:
        'Mẫu cũng thêm tiền lương thường lệ của quý vị là {pay} mỗi tháng. Hãy kiểm tra xem số đó có đúng cho tháng này không trước khi quý vị ký.',
      rowsStayEmpty: 'Các dòng ghi ngày vẫn để trống. Chúng tôi không biết quý vị đã làm việc vào những ngày nào.',
      button: 'Tạo bảng ghi giờ của tôi',
    },
    steps: {
      title: 'Việc cần làm tiếp theo',
      body: 'Một trang ghi các bước của quý vị, gọi cho ai, và cách báo cáo. Trang này dành cho quý vị, không phải cho cơ quan.',
      button: 'Tạo trang các bước tiếp theo của tôi',
      keep: 'Cần giữ: {item}',
      openQuestion: 'Câu hỏi còn bỏ ngỏ: {item}',
      forPrograms: 'Cho {programs}',
      waysTitle: 'Cách báo cáo số giờ của quý vị hoặc một trường hợp miễn trừ',
      waysSource: 'Đây là các cách Oregon liệt kê trên oregon.gov. Chúng tôi đã đọc vào ngày {date}.',
      ways: {
        phoneHours: {
          ohp: 'Thứ Hai đến thứ Sáu, 7 giờ sáng đến 6 giờ chiều, giờ Thái Bình Dương',
          snap: 'Thứ Hai đến thứ Sáu, 8 giờ sáng đến 5 giờ chiều, giờ Thái Bình Dương',
        },
        phone: {
          ohp: {
            label: 'Điện thoại cho OHP ({line})',
            note: 'Hãy gọi để báo cáo số giờ của quý vị hoặc một trường hợp miễn trừ, hoặc để hỏi. Giờ làm việc: {hours}.',
          },
          snap: {
            label: 'Điện thoại hỏi về quy định về việc làm của SNAP ({line})',
            note: 'Hãy gọi để báo cáo một trường hợp miễn trừ, nộp bằng chứng, hoặc để hỏi. Giờ làm việc: {hours}. Quý vị có thể yêu cầu thông dịch viên.',
          },
        },
        phoneChanges: {
          label: 'Điện thoại cho các thay đổi khác về SNAP ({line})',
          note: 'Hãy gọi để báo cáo một thay đổi, như số giờ làm việc giảm. Giờ làm việc: {hours}.',
        },
        online: {
          label: 'Trực tuyến ({name})',
          note: 'Hãy đăng nhập vào tài khoản ONE của quý vị. Ở đó quý vị có thể báo cáo số giờ, các hoạt động của quý vị, hoặc một trường hợp miễn trừ. Ứng dụng {app} cũng dùng được.',
        },
        inPerson: {
          label: 'Đến trực tiếp',
          note: 'Hãy đến một văn phòng ODHS tại địa phương. Trang mạng này liệt kê các văn phòng đó.',
        },
        email: {
          label: 'Email hỏi về quy định về việc làm của SNAP',
          note: 'Hãy ghi họ tên đầy đủ và số điện thoại của quý vị. Hãy cho biết thời gian tốt nhất để liên lạc với quý vị. Thêm số hồ sơ SNAP của quý vị nếu có. Hãy nói rõ trường hợp miễn trừ nào phù hợp với quý vị, hoặc quý vị đáp ứng quy định bằng cách nào. Gửi kèm bằng chứng, như phiếu lương hoặc một lá thư có chữ ký.',
        },
        mail: {
          label: 'Gửi thư qua bưu điện cho OHP',
          labelSnap: 'Gửi thư qua bưu điện cho SNAP',
          valueSnap: 'Dùng địa chỉ nhận thư ghi trên các thư thông báo SNAP của quý vị',
        },
        help: {
          label: 'Trợ giúp về OHP',
          note: 'Tìm một người hỗ trợ OHP được chứng nhận ở gần quý vị.',
        },
      },
      dates: {
        ohpStart: 'Quy định về việc làm của OHP bắt đầu',
        ohpNoClosure: 'Oregon cho biết không ai bị mất OHP vì quy định này đến hết ngày',
      },
    },
    contactUnverified: 'Chúng tôi chưa xác nhận số điện thoại này. Hãy kiểm tra số trên một lá thư của cơ quan.',
    working: 'Đang tạo tệp PDF của quý vị…',
    done: 'Tệp PDF của quý vị đã sẵn sàng. Hãy xem trong thư mục tải xuống.',
    failed: 'Chúng tôi không thể tạo tệp PDF. Hãy kiểm tra kết nối của quý vị, rồi thử lại.',
    notices: {
      'left-blank':
        'Một phần quý vị đã nhập có chữ hoặc ký hiệu mà tệp PDF không hiển thị được. Dòng đó được để trống. Xin quý vị tự viết tay vào dòng đó.',
      'rows-left-out':
        'Một số dòng đã bị bỏ ra khỏi bảng ghi giờ. Mỗi dòng cần có một ngày trong tháng của bảng ghi và số giờ từ 0 đến 24.',
    },
  },

  letterGrounds,
};
