import type { CoverageStrings } from './strings';

/**
 * Vietnamese for every sentence in `COVERAGE_STRINGS_EN`, with the same shape
 * and the same `{name}` values. Program terms follow Oregon's own Vietnamese
 * papers (OHP-SNAP-Crosswalk-VI.pdf and Work-Activity-Exemptions-VI.pdf on
 * www.oregon.gov): "quy định về việc làm", "miễn trừ", "gia hạn", "quý vị".
 * The hedges keep their strength: "appear" is "có vẻ", "may" is "có thể".
 */

const yesNo = { yes: 'Có', no: 'Không' };

const questions: CoverageStrings['questions'] = {
  benefits: {
    text: 'Hiện nay quý vị đang nhận những trợ cấp nào dưới đây?',
    help: 'OHP là Oregon Health Plan (Chương trình Bảo hiểm Y tế Oregon). Đây là bảo hiểm y tế miễn phí. Chương trình này còn được gọi là Medicaid. SNAP là tiền mua thực phẩm, được nạp vào thẻ Oregon Trail.',
    options: {
      ohp: 'Chương trình Bảo hiểm Y tế Oregon (OHP)',
      snap: 'Trợ cấp thực phẩm SNAP',
      both: 'Cả hai',
    },
  },
  age: {
    text: 'Quý vị bao nhiêu tuổi?',
    help: 'Quy định tùy theo tuổi của quý vị.',
  },
  county: {
    text: 'Quý vị sống ở quận nào?',
    help: 'Quy định của SNAP đang có hiệu lực ở hầu hết tiểu bang Oregon. ODHS liệt kê bảy quận và một số vùng đất của Bộ lạc là được miễn trừ đến hết năm 2026.',
    options: { not_sure: 'Tôi không chắc' },
  },
  pregnancy: {
    text: 'Quý vị có đang mang thai, hoặc đã mang thai trong 12 tháng qua không?',
    options: {
      pregnant: 'Tôi đang mang thai',
      recent: 'Tôi đã mang thai trong 12 tháng qua',
      no: 'Không',
    },
  },
  medicare: {
    text: 'Quý vị có Medicare không?',
    help: 'Medicare là chương trình bảo hiểm y tế của liên bang cho người từ 65 tuổi trở lên. Một số người khuyết tật cũng có Medicare. Thẻ có màu đỏ, trắng và xanh dương.',
    options: { yes: 'Có', no: 'Không', not_sure: 'Tôi không chắc' },
  },
  tribal: {
    text: 'Quý vị có phải là Người Mỹ Bản Địa hoặc Người Bản Địa Alaska không?',
    options: {
      member: 'Có, tôi là thành viên đã ghi danh của một bộ lạc được liên bang công nhận, hoặc tôi là Người Bản Địa Alaska',
      ihs_eligible:
        'Tôi không phải là thành viên đã ghi danh. Nhưng tôi có thể nhận dịch vụ chăm sóc dành cho người bản địa từ Indian Health Service (Cơ quan Y tế Người Mỹ Bản Địa), phòng khám của bộ lạc, hoặc phòng khám dành cho người bản địa tại đô thị',
      no: 'Không',
    },
  },
  caresForChild: {
    text: 'Có trẻ em nào mà quý vị chịu trách nhiệm chăm sóc đang sống cùng quý vị không?',
    help: 'Hãy chọn Có nếu quý vị là cha mẹ hoặc người giám hộ hợp pháp của trẻ, hoặc là người thân đang chăm sóc trẻ. Nếu quý vị chăm sóc một trẻ không sống cùng quý vị, hãy chọn Không ở đây và báo cho ODHS biết. Đối với OHP, điều đó vẫn có thể giúp quý vị được miễn trừ.',
    options: yesNo,
  },
  youngestChildAge: {
    text: 'Trẻ nhỏ nhất bao nhiêu tuổi?',
    help: 'Nếu trẻ chưa tròn 1 tuổi, hãy nhập 0.',
  },
  health: {
    text: 'Có điều nào dưới đây đúng với quý vị không? Hãy chọn tất cả những điều phù hợp.',
    help: 'Vấn đề sức khỏe có thể là một chấn thương hoặc một bệnh kéo dài. Đó có thể là một bệnh về sức khỏe tâm thần. Đó có thể là vấn đề về ma túy hoặc rượu. Chỉ tham gia một nhóm hỗ trợ, như AA hoặc NA, thì không phải là chương trình điều trị.',
    options: {
      ssi_ssdi: 'Tôi nhận SSI hoặc SSDI (trợ cấp khuyết tật từ Sở An sinh Xã hội)',
      other_disability_pay:
        'Tôi nhận trợ cấp khuyết tật khác. Ví dụ: VA, bồi thường lao động (workers’ comp), hoặc bảo hiểm tư nhân.',
      health_condition:
        'Tôi có vấn đề sức khỏe, về thể chất hoặc tâm thần, khiến tôi khó làm việc hoặc khó làm các việc hằng ngày',
      in_treatment: 'Tôi đang tham gia một chương trình điều trị cai nghiện ma túy hoặc rượu',
      cares_for_disabled: 'Tôi chăm sóc một người khuyết tật hoặc người bệnh rất nặng',
    },
  },
  situations: {
    text: 'Có điều nào dưới đây đúng với quý vị không? Hãy chọn tất cả những điều phù hợp.',
    help: 'Quý vị đã nộp đơn xin trợ cấp thất nghiệp và vẫn đang chờ? VA có trả tiền cho quý vị ở mức 100% không? Nếu có, hãy báo cho ODHS biết. Điều đó cũng có thể được tính. Ở Oregon, trẻ em trong hệ thống chăm sóc nuôi dưỡng (foster care) được nhận OHP. OHP là Medicaid.',
    options: {
      veteran_total: 'Tôi là cựu chiến binh. VA xếp hạng mức độ khuyết tật của tôi là toàn bộ (100%)',
      veteran_partial: 'Tôi là cựu chiến binh. VA xếp hạng mức độ khuyết tật của tôi dưới 100%',
      foster_care_at_18:
        'Tôi ở trong hệ thống chăm sóc nuôi dưỡng (foster care) khi tôi tròn 18 tuổi. Tôi có OHP hoặc Medicaid trong thời gian ở foster care',
      tanf_jobs:
        'Tôi nhận trợ cấp tiền mặt TANF, và tôi đang đáp ứng các quy định về việc làm của TANF (kế hoạch JOBS của tôi)',
      unemployment_benefits: 'Hiện nay tôi đang nhận trợ cấp thất nghiệp',
      recent_release: 'Tôi được trả tự do khỏi nhà tù hoặc trại giam trong 9 tháng qua',
    },
  },
  school: {
    text: 'Quý vị có đang học trung học, chương trình GED, cao đẳng hoặc đại học, hoặc trường dạy nghề và kỹ thuật không?',
    help: 'Không chắc? Hãy hỏi trường xem quý vị có được tính là học ít nhất nửa thời gian (half-time) hay không. Một câu hỏi sau sẽ hỏi về chương trình đào tạo nghề.',
    options: {
      half_time_or_more: 'Có, từ nửa thời gian trở lên',
      less_than_half_time: 'Có, dưới nửa thời gian',
      none: 'Không',
    },
  },
  workHours: {
    text: 'Trong một tháng bình thường, quý vị làm việc có lương bao nhiêu giờ?',
    help: 'Hãy tính tất cả các công việc của quý vị, việc làm tự do (gig), và việc quý vị tự làm chủ. Cũng tính cả công việc quý vị làm để đổi lấy chỗ ở hoặc các nhu cầu khác. Nếu quý vị biết số giờ trong một tuần, hãy nhân với 4. Nhập 0 nếu hiện nay quý vị không đi làm.',
  },
  monthlyEarnings: {
    text: 'Trong một tháng bình thường, quý vị kiếm được bao nhiêu tiền từ việc làm, trước khi trừ thuế?',
    help: 'Hãy cộng tiền lương từ tất cả các công việc của quý vị. Dùng số tiền trước khi trừ thuế. Nếu quý vị tự làm chủ, hãy trừ đi các chi phí cho công việc. Ước lượng gần đúng cũng được.',
  },
  householdMonthlyIncome: {
    text: 'Trong một tháng bình thường, hộ gia đình của quý vị có tổng thu nhập là bao nhiêu, trước khi trừ thuế?',
    help: 'Đối với OHP, thu nhập của hộ gia đình quý vị có thể đáp ứng quy định. Hãy tính tiền lương của quý vị và tiền lương của vợ hoặc chồng đang sống cùng quý vị. Nếu quý vị tự làm chủ, hãy trừ đi các chi phí cho công việc. ODHS quyết định còn những ai khác được tính. Hãy tính cả tiền trợ cấp thất nghiệp và tiền An sinh Xã hội. Đừng tính SSI, SNAP, tiền cấp dưỡng nuôi con, tiền hoàn thuế, hoặc phần lớn các trợ cấp của VA. Ước lượng gần đúng cũng được.',
  },
  otherActivities: {
    text: 'Quý vị có làm việc nào dưới đây không? Hãy chọn tất cả những việc phù hợp.',
    options: {
      work_program: 'Một chương trình việc làm hoặc đào tạo nghề, như STEP hoặc một chương trình của WorkSource ở Oregon',
      volunteer: 'Làm tình nguyện hoặc phục vụ cộng đồng cho một tổ chức có thể xác nhận số giờ của tôi',
    },
  },
  workProgramHours: {
    text: 'Trong một tháng bình thường, quý vị dành bao nhiêu giờ cho chương trình việc làm hoặc đào tạo? Đừng tính thời gian quý vị chỉ dùng để tìm việc.',
    help: 'Thời gian chỉ dùng để tìm việc có thể không được tính. Ở hầu hết các chương trình, thời gian đó phải ít hơn một nửa số giờ của quý vị. Nếu đúng như vậy, hãy yêu cầu ODHS tính cả thời gian đó.',
  },
  volunteerHours: {
    text: 'Trong một tháng bình thường, quý vị làm tình nguyện bao nhiêu giờ?',
    help: 'Đối với OHP, chỉ tính số giờ làm cho một cơ quan công hoặc một tổ chức phi lợi nhuận có ghi lại số giờ đó, và đừng tính hoạt động chính trị. Đối với SNAP, quý vị cần một lá thư có chữ ký ghi rõ số giờ của quý vị.',
  },
  otherFacts: {
    text: 'Còn vài điều cuối. Có điều nào dưới đây đúng với quý vị không? Hãy chọn tất cả những điều phù hợp.',
    options: {
      seasonal: 'Tôi làm việc theo mùa. Tôi chỉ làm một phần của năm, như làm nông trại, đánh cá, hoặc làm trong dịp lễ',
      hospital_stay:
        'Tôi đã ở lại ít nhất một đêm trong bệnh viện, cơ sở điều dưỡng (nursing home), hoặc bệnh viện tâm thần trong 6 tháng qua',
      medical_travel:
        'Tôi đã phải đi xa nhà trong thời gian dài để chữa một bệnh nặng. Việc chữa bệnh là cho tôi hoặc cho một người sống phụ thuộc vào tôi',
      disaster: 'Tổng thống đã tuyên bố tình trạng thảm họa hoặc khẩn cấp tại quận của tôi',
    },
  },
  earningsLast6Months: {
    text: 'Trong 6 tháng qua, quý vị kiếm được tổng cộng bao nhiêu tiền từ việc làm, trước khi trừ thuế?',
    help: 'Hãy cộng cả 6 tháng. Nếu quý vị tự làm chủ, hãy trừ đi các chi phí cho công việc. Ước lượng gần đúng cũng được.',
  },
};

const ruleLabels: CoverageStrings['ruleLabels'] = {
  'ohp.covered.adult_group':
    'Quy định về việc làm của OHP áp dụng cho ai: người lớn từ 19 đến 64 tuổi thuộc nhóm người lớn của OHP',
  'ohp.auto.under_19': 'Dưới 19 tuổi: quy định được tính là đã đáp ứng',
  'ohp.auto.medicare': 'Có Medicare: quy định được tính là đã đáp ứng',
  'ohp.auto.other_group': 'Thuộc một nhóm OHP khác: quy định được tính là đã đáp ứng',
  'ohp.auto.recent_release':
    'Từng ở trong nhà tù hoặc trại giam trong 3 tháng trước một tháng nào đó: tháng đó được tính là đã đáp ứng',
  'ohp.exempt.former_foster_youth': 'Thanh thiếu niên từng được nuôi dưỡng (foster care), dưới 26 tuổi',
  'ohp.exempt.former_foster_youth_group':
    'Ai được tính là thanh thiếu niên từng được nuôi dưỡng: dưới 26 tuổi, ở trong foster care lúc 18 tuổi, và có Medicaid vào lúc đó',
  'ohp.exempt.tribal': 'Người Mỹ Bản Địa và Người Bản Địa Alaska',
  'ohp.exempt.caregiver_child': 'Cha mẹ hoặc người chăm sóc trẻ từ 13 tuổi trở xuống',
  'ohp.exempt.caregiver_disabled':
    'Cha mẹ hoặc người chăm sóc một người khuyết tật: ai được tính là người chăm sóc',
  'ohp.exempt.veteran_total':
    'Cựu chiến binh được xếp hạng khuyết tật toàn bộ (100 phần trăm), dù là vĩnh viễn hay không',
  'ohp.exempt.medically_frail':
    'Sức khỏe suy yếu về mặt y khoa (medically frail) hoặc có nhu cầu y tế đặc biệt: một tình trạng sức khỏe khiến khó đáp ứng quy định',
  'ohp.exempt.tanf': 'Đang đáp ứng các quy định về việc làm của TANF',
  'ohp.exempt.snap_work_rule':
    'Thuộc một hộ gia đình nhận SNAP và không được miễn trừ khỏi các quy định về việc làm của SNAP',
  'ohp.exempt.snap_work_rule_reading':
    'Cách cơ quan liên bang hiểu lý do miễn trừ qua SNAP: quy định của SNAP phải áp dụng cho quý vị, và tiểu bang không kiểm tra xem quý vị có đáp ứng quy định đó hay không',
  'ohp.exempt.treatment': 'Đang tham gia một chương trình điều trị cai nghiện ma túy hoặc rượu',
  'ohp.exempt.pregnant': 'Đang mang thai, hoặc được bảo hiểm sau khi mang thai',
  'ohp.exempt.postpartum':
    'Bảo hiểm trong 12 tháng sau khi mang thai, cho người đã có Medicaid trong thời gian mang thai',
  'ohp.activity.work': 'Làm việc ít nhất 80 giờ mỗi tháng',
  'ohp.activity.community_service': 'Phục vụ cộng đồng ít nhất 80 giờ mỗi tháng: những gì được tính',
  'ohp.activity.work_program': 'Tham gia một chương trình việc làm ít nhất 80 giờ mỗi tháng',
  'ohp.activity.school': 'Đi học ít nhất nửa thời gian: những trường nào được tính',
  'ohp.activity.combination':
    'Kết hợp số giờ làm việc, phục vụ cộng đồng, chương trình việc làm và đi học để cộng lại đủ 80 giờ',
  'ohp.activity.income':
    'Thu nhập hằng tháng của hộ gia đình ít nhất bằng 80 giờ làm việc với mức lương tối thiểu của liên bang',
  'ohp.activity.seasonal': 'Người làm việc theo mùa: thu nhập trung bình trong 6 tháng qua',
  'ohp.hardship.optional': 'Những tháng khó khăn mà tiểu bang có thể chọn bỏ qua. Oregon có bỏ qua',
  'ohp.timing.lookback': 'Những tháng nào được kiểm tra',
  'ohp.timing.six_month_renewal':
    'Gia hạn OHP mỗi 6 tháng cho nhóm người lớn, trừ các thành viên là Người Mỹ Bản Địa và Người Bản Địa Alaska',
  'ohp.reporting.data_first': 'Tiểu bang phải kiểm tra các hồ sơ mình đã có trước',
  'ohp.reporting.notice_30_days':
    'Thư thông báo và 30 ngày để trả lời, tính từ ngày quý vị nhận được thư, trước khi OHP có thể chấm dứt',
  'ohp.timing.federal_start': 'Khi nào các tiểu bang phải bắt đầu áp dụng quy định',
  'ohp.timing.oregon_start':
    'Khi nào Oregon bắt đầu áp dụng quy định, và một tiểu bang có thể được cho thêm bao nhiêu thời gian',
  'ohp.consequence.marketplace': 'Trợ giúp trả phí bảo hiểm Marketplace sau khi mất OHP vì quy định này',
  'snap.covered.age':
    'Giới hạn thời gian của SNAP áp dụng cho ai, tính theo tuổi. Oregon áp dụng cho người từ 18 đến 64 tuổi',
  'snap.limit.three_in_36':
    'Giới hạn thời gian của SNAP: 3 tháng trong 36 tháng nếu không đáp ứng quy định về việc làm',
  'snap.exempt.unfit': 'Không thể làm việc vì lý do sức khỏe thể chất hoặc tâm thần',
  'snap.exempt.unfit_proof': 'Cách chứng minh quý vị không thể làm việc',
  'snap.exempt.child_under_14': 'Chịu trách nhiệm chăm sóc một trẻ dưới 14 tuổi',
  'snap.exempt.general_work_rules': 'Được miễn trừ theo các quy định chung về việc làm của SNAP',
  'snap.exempt.pregnant': 'Đang mang thai',
  'snap.exempt.tribal': 'Người Mỹ Bản Địa và Người Bản Địa Alaska',
  'snap.exempt.removed_2023':
    'Luật năm 2025 đã thay danh sách các trường hợp miễn trừ. Người vô gia cư, cựu chiến binh và thanh thiếu niên từng được nuôi dưỡng (foster care) không còn trong danh sách',
  'snap.exempt.unemployment_benefits':
    'Đang nhận trợ cấp thất nghiệp, hoặc đã nộp đơn và đang làm theo các quy định về việc làm của trợ cấp đó',
  'snap.exempt.tanf_work_rules': 'Đang đáp ứng các quy định về việc làm của TANF',
  'snap.exempt.child_under_6': 'Đang chăm sóc một trẻ dưới 6 tuổi',
  'snap.exempt.care_incapacitated': 'Đang chăm sóc một người không thể tự chăm sóc bản thân',
  'snap.exempt.student': 'Học sinh, sinh viên ghi danh học ít nhất nửa thời gian',
  'snap.exempt.treatment': 'Đang tham gia một chương trình điều trị cai nghiện ma túy hoặc rượu',
  'snap.exempt.thirty_hours_or_wages':
    'Làm việc 30 giờ mỗi tuần, hoặc kiếm được số tiền bằng 30 giờ làm việc với mức lương tối thiểu',
  'snap.exempt.discretionary': 'Các trường hợp miễn trừ thêm mà tiểu bang có thể cấp',
  'snap.activity.work': 'Làm việc 20 giờ mỗi tuần, tính trung bình trong tháng',
  'snap.activity.work_types': 'Những gì được tính là việc làm',
  'snap.activity.unpaid_work': 'Việc làm không lương và làm tình nguyện',
  'snap.activity.work_program': 'Tham gia một chương trình việc làm 20 giờ mỗi tuần',
  'snap.activity.workfare': 'Workfare (làm việc để giữ trợ cấp)',
  'snap.activity.combination': 'Cộng số giờ làm việc và số giờ tham gia chương trình việc làm',
  'snap.activity.oregon_earnings': 'Oregon: kiếm được ít nhất $580 mỗi tháng',
  'snap.reporting.good_cause': 'Thiếu giờ vì có lý do chính đáng',
  'snap.reporting.hours_drop': 'Báo cho cơ quan biết khi số giờ của quý vị giảm xuống dưới 20 giờ mỗi tuần',
  'snap.timing.regain': 'Cách nhận lại SNAP sau khi hết giới hạn thời gian',
  'snap.timing.area_waiver': 'Những khu vực đang tạm ngưng áp dụng giới hạn thời gian',
};

const ruleNotes: CoverageStrings['ruleNotes'] = {
  'ohp.timing.six_month_renewal':
    'Luật liên bang quy định việc gia hạn mỗi sáu tháng từ tháng 1 năm 2027. Oregon cho biết việc này bắt đầu vào cuối năm 2027 và chưa đưa ra ngày cụ thể.',
  'snap.activity.oregon_earnings':
    'Cách xét theo tiền lương này có trên trang mạng của ODHS, không có trong quy định liên bang. Hai trang của ODHS diễn đạt điều này theo hai cách khác nhau. Hãy hỏi ODHS trước khi quý vị dựa vào đó.',
  'snap.timing.area_waiver':
    'ODHS liệt kê bảy quận và một số vùng đất của Bộ lạc là được miễn trừ đến hết năm 2026. ODHS chưa công bố danh sách cho năm 2027. Hãy hỏi ODHS để biết chắc.',
};

const headlines: CoverageStrings['headlines'] = {
  ohp: {
    not_applicable: 'Quy định về việc làm của OHP có vẻ không áp dụng cho quý vị.',
    exempt: 'Quý vị có vẻ được miễn trừ khỏi quy định về việc làm của OHP.',
    meeting: 'Quý vị có vẻ đáp ứng quy định về việc làm của OHP.',
    short: 'Quy định về việc làm của OHP có vẻ áp dụng cho quý vị, và quý vị có vẻ chưa đáp ứng đủ.',
    cannot_tell: 'Chúng tôi chưa thể biết quý vị có đáp ứng quy định về việc làm của OHP hay không.',
  },
  snap: {
    not_applicable: 'Quy định về việc làm của SNAP có vẻ không áp dụng cho quý vị.',
    exempt: 'Quý vị có vẻ được miễn trừ khỏi quy định về việc làm của SNAP.',
    meeting: 'Quý vị có vẻ đáp ứng quy định về việc làm của SNAP.',
    short: 'Quy định về việc làm của SNAP có vẻ áp dụng cho quý vị, và quý vị có vẻ chưa đáp ứng đủ.',
    cannot_tell: 'Chúng tôi chưa thể biết quý vị có đáp ứng quy định về việc làm của SNAP hay không.',
  },
};

const headlineVariants: CoverageStrings['headlineVariants'] = {
  ohp_through_snap:
    'Hiện tại quý vị có vẻ được miễn trừ khỏi quy định về việc làm của OHP. Điều này chỉ kéo dài trong thời gian quý vị nhận SNAP và quy định về việc làm của SNAP áp dụng cho quý vị.',
  ohp_short_may_be_exempt:
    'Quy định về việc làm của OHP có vẻ áp dụng cho quý vị, và quý vị có vẻ chưa đáp ứng đủ. Một lý do quý vị đã nêu có thể giúp quý vị được miễn trừ. Hãy hỏi {agency}.',
  snap_short_may_be_exempt:
    'Quy định về việc làm của SNAP có vẻ áp dụng cho quý vị, và quý vị có vẻ chưa đáp ứng đủ. Một lý do quý vị đã nêu có thể giúp quý vị được miễn trừ. Hãy hỏi {agency}.',
  snap_county_through:
    'Quy định về việc làm của SNAP có vẻ không áp dụng tại Quận {county} đến hết ngày {date}. Chúng tôi chưa thể biết về năm {nextYear}.',
};

const reasons: CoverageStrings['reasons'] = {
  ohp_under_19: 'Quý vị dưới {minAge} tuổi. Quy định về việc làm của OHP bắt đầu áp dụng từ {minAge} tuổi.',
  ohp_65_or_older:
    'Quý vị trên {maxAge} tuổi. Quy định về việc làm của OHP áp dụng cho người lớn từ {minAge} đến {maxAge} tuổi.',
  ohp_medicare: 'Quý vị có Medicare. Quy định về việc làm của OHP không áp dụng cho người có Medicare.',
  ohp_pregnant: 'Quý vị đang mang thai. Quy định về việc làm của OHP không áp dụng cho người đang mang thai.',
  ohp_group_unknown:
    'Quy định này áp dụng cho người lớn nhận OHP qua nhóm người lớn. {agency} biết quý vị thuộc nhóm nào. Nếu quý vị nhận OHP theo cách khác, quy định này có thể không áp dụng cho quý vị.',
  ohp_medicare_unknown:
    'Quý vị không chắc mình có Medicare hay không. Nếu có, quy định này có vẻ không áp dụng cho quý vị.',
  ohp_hours_met:
    'Quý vị đã khai {hours} giờ mỗi tháng gồm làm việc, làm tình nguyện và chương trình việc làm. Quy định yêu cầu {required} giờ.',
  ohp_hours_short:
    'Quý vị đã khai {hours} giờ mỗi tháng gồm làm việc, làm tình nguyện và chương trình việc làm. Quy định yêu cầu {required} giờ. Quý vị có vẻ còn thiếu {short} giờ.',
  ohp_income_met:
    'Quý vị đã khai kiếm được {earnings} mỗi tháng từ việc làm. Số tiền đó ít nhất bằng {threshold}, nên tiền lương của quý vị có vẻ đáp ứng quy định. {agency} quyết định những gì được tính là thu nhập.',
  ohp_household_income_met:
    'Quý vị đã khai thu nhập của hộ gia đình là {income} mỗi tháng. Số tiền đó ít nhất bằng {threshold}, nên có vẻ đáp ứng quy định. {agency} quyết định thu nhập của những ai được tính.',
  ohp_income_short:
    'Quý vị đã khai thu nhập là {earnings} mỗi tháng. Cách đáp ứng bằng thu nhập cần ít nhất {threshold} mỗi tháng cho hộ gia đình của quý vị.',
  ohp_school_met: 'Quý vị đang đi học ít nhất nửa thời gian. Điều đó có vẻ đáp ứng quy định.',
  ohp_school_part_time:
    'Quý vị đang đi học dưới nửa thời gian. Thời gian học trên lớp có thể được tính vào số giờ: khoảng {hours} giờ mỗi tháng cho mỗi tín chỉ. Hãy yêu cầu {agency} tính thời gian đó.',
  ohp_seasonal_maybe:
    'Quý vị làm việc theo mùa. Tiền lương của quý vị trong {months} tháng qua trung bình là {average} mỗi tháng. Quy định yêu cầu {threshold}. {agency} quyết định việc làm của quý vị có được tính là việc làm theo mùa hay không.',
  ohp_seasonal_short:
    'Tiền lương của quý vị trong {months} tháng qua trung bình là {average} mỗi tháng. Cách đáp ứng dành cho việc làm theo mùa cần {threshold}.',
  ohp_unemployment_not_listed:
    'Việc nhận trợ cấp thất nghiệp không có trong danh sách các trường hợp miễn trừ của OHP.',
  ohp_if_snap_stops:
    'Nếu SNAP của quý vị ngừng, quy định về việc làm của OHP sẽ áp dụng riêng cho quý vị. Điều tương tự cũng xảy ra nếu {agency} miễn trừ cho quý vị khỏi quy định về việc làm của SNAP. Dưới đây là tình trạng của quý vị khi đó.',
  ohp_snap_not_counted:
    'Quý vị nhận SNAP, nhưng quy định về việc làm của SNAP có vẻ không áp dụng cho quý vị. Vì vậy SNAP không giúp quý vị được miễn trừ khỏi quy định về việc làm của OHP. Oregon cho biết khi đó quý vị cần đáp ứng quy định của OHP hoặc có một trường hợp miễn trừ của OHP.',
  snap_under_18: 'Quý vị dưới {minAge} tuổi. Quy định về việc làm của SNAP bắt đầu áp dụng từ {minAge} tuổi.',
  snap_65_or_older:
    'Quý vị trên {maxAge} tuổi. Quy định về việc làm của SNAP áp dụng cho người lớn từ {minAge} đến {maxAge} tuổi.',
  snap_pregnant: 'Quý vị đang mang thai. Quy định về việc làm của SNAP không áp dụng trong thời gian mang thai.',
  snap_county_waived: 'Giới hạn thời gian của SNAP hiện đang tạm ngưng tại Quận {county}.',
  snap_county_unknown:
    'Giới hạn thời gian của SNAP có thể áp dụng tại nơi quý vị sống. Chúng tôi không thể xác nhận điều đó cho quận của quý vị. Hãy hỏi {agency} để biết chắc.',
  snap_county_exempt_list:
    '{agency} đã liệt kê Quận {county} là được miễn trừ khỏi quy định về việc làm của SNAP đến hết ngày {date}. {agency} chưa công bố danh sách cho năm {nextYear}. Hãy hỏi {agency} xem hiện nay quy định có áp dụng cho quý vị hay không.',
  snap_county_exempt_through:
    '{agency} liệt kê Quận {county} là nơi người dân không phải đáp ứng quy định về việc làm của SNAP đến hết ngày {date}.',
  snap_county_next_list:
    '{agency} chưa công bố danh sách các quận được miễn trừ cho năm {nextYear}. Danh sách có thể thay đổi vào mỗi tháng 1. Hãy kiểm tra lại vào tháng 1. Hoặc hỏi {agency} ngay bây giờ.',
  snap_if_rule_returns:
    'Nếu quy định về việc làm của SNAP áp dụng tại Quận {county} trong năm {nextYear}, thì dưới đây là tình trạng của quý vị khi đó.',
  snap_oregon_pay_maybe:
    'Quý vị đã khai kiếm được {earnings} mỗi tháng từ việc làm. Trang mạng của {agency} cho biết tiền lương ít nhất {threshold} mỗi tháng có thể đáp ứng quy định. Hãy yêu cầu {agency} tính tiền lương của quý vị.',
  snap_hours_met:
    'Quý vị đã khai {hours} giờ mỗi tháng. Quy định yêu cầu {required} giờ. Tức là {weekly} giờ mỗi tuần.',
  snap_hours_short:
    'Trong số giờ quý vị đã khai, có {hours} giờ mỗi tháng chắc chắn được tính. Quy định yêu cầu {required} giờ. Quý vị có vẻ còn thiếu {short} giờ.',
  snap_hours_maybe:
    'Quý vị đã khai tổng cộng {possible} giờ mỗi tháng. Chỉ có {hours} giờ trong số đó chắc chắn được tính. Quy định yêu cầu {required} giờ.',
  snap_thirty_hours_met:
    'Quý vị làm việc khoảng {weeklyHours} giờ mỗi tuần hoặc nhiều hơn. Riêng điều đó có vẻ đã đáp ứng quy định.',
  snap_wages_met:
    'Quý vị đã khai kiếm được {earnings} mỗi tháng từ việc làm. Tức là khoảng {weekly} mỗi tuần. Tiền lương từ {threshold} mỗi tuần trở lên có vẻ đáp ứng quy định.',
  snap_wages_met_monthly:
    'Quý vị đã khai kiếm được {earnings} mỗi tháng từ việc làm. {agency} cho biết tiền lương từ {oregon} mỗi tháng trở lên là đủ. Điều đó có vẻ đáp ứng quy định.',
  snap_wages_short:
    'Quý vị đã khai kiếm được {earnings} mỗi tháng từ việc làm. Tức là khoảng {weekly} mỗi tuần. Cách đáp ứng bằng tiền lương cần {threshold} mỗi tuần.',
  snap_veteran_not_exempt:
    'Riêng việc là cựu chiến binh không giúp quý vị được miễn trừ khỏi quy định về việc làm của SNAP. Điều này đã thay đổi vào năm 2025.',
  snap_foster_not_exempt:
    'Việc từng ở trong hệ thống chăm sóc nuôi dưỡng (foster care) không còn giúp quý vị được miễn trừ khỏi quy định về việc làm của SNAP. Điều này đã thay đổi vào năm 2025.',
  child_age_unknown:
    'Quý vị chăm sóc một trẻ. Chúng tôi cần biết tuổi của trẻ để biết điều đó có giúp quý vị được miễn trừ hay không.',
  hours_unknown: 'Chúng tôi chưa biết số giờ làm việc của quý vị.',
};

const grounds: CoverageStrings['grounds'] = {
  ohp: {
    ohp_child: {
      text: 'Quý vị là cha mẹ hoặc người chăm sóc của một trẻ từ {maxAge} tuổi trở xuống. Điều này có vẻ giúp quý vị được miễn trừ.',
      claim: 'Hãy bảo đảm {agency} đã ghi con của quý vị là sống trong nhà quý vị, với ngày sinh đúng.',
      proof: 'Giấy khai sinh của con quý vị, hoặc hồ sơ của trường hay hồ sơ y tế cho thấy tuổi và địa chỉ của trẻ.',
    },
    ohp_tribal: {
      text: 'Quý vị là Người Mỹ Bản Địa hoặc Người Bản Địa Alaska. Điều này có vẻ giúp quý vị được miễn trừ.',
      claim: 'Hãy báo cho {agency} biết quý vị là Người Mỹ Bản Địa hoặc Người Bản Địa Alaska.',
      proof:
        'Thẻ bộ lạc hoặc thư xác nhận ghi danh bộ lạc của quý vị. Thư từ phòng khám y tế dành cho người bản địa của quý vị cũng được.',
    },
    ohp_veteran: {
      text: 'Quý vị là cựu chiến binh, và VA xếp hạng mức độ khuyết tật của quý vị là toàn bộ. Điều này có vẻ giúp quý vị được miễn trừ.',
      claim:
        'Hãy báo cho {agency} biết quý vị là cựu chiến binh. Hãy nói mức xếp hạng VA của quý vị là toàn bộ (100%). Nếu mức xếp hạng không phải là vĩnh viễn, quý vị nên chuẩn bị xác nhận lại mỗi năm.',
      proof: 'Thư về quyền lợi VA của quý vị cho thấy mức xếp hạng toàn bộ (100%).',
    },
    ohp_treatment: {
      text: 'Quý vị đang tham gia một chương trình điều trị cai nghiện ma túy hoặc rượu. Điều này có vẻ giúp quý vị được miễn trừ.',
      claim:
        'Hãy báo cho {agency} biết quý vị đang tham gia một chương trình điều trị. Hãy hỏi xem {agency} có đặt thời gian tham gia tối thiểu trong chương trình hay không.',
      proof: 'Thư từ chương trình điều trị của quý vị cho biết quý vị có tham gia.',
    },
    ohp_disability_benefits: {
      text: 'Quý vị nhận SSI hoặc SSDI. Oregon liệt kê việc nhận SSDI hoặc SSI là một trường hợp miễn trừ vì sức khỏe. Quy định về việc làm của OHP cũng có vẻ không áp dụng cho người nhận SSI. Điều này có vẻ giúp quý vị được miễn trừ.',
      claim:
        'Hãy báo cho {agency} biết quý vị nhận SSI hoặc SSDI. Hãy yêu cầu được ghi nhận là được miễn trừ. Trong năm 2027, Oregon không yêu cầu giấy xác nhận của bác sĩ.',
      proof: 'Thư quyết định trợ cấp (award letter) của quý vị từ Sở An sinh Xã hội.',
    },
    ohp_tanf: {
      text: 'Quý vị nhận TANF và đang đáp ứng các quy định về việc làm của TANF. Điều này có vẻ giúp quý vị được miễn trừ.',
      claim:
        'Quý vị không cần gửi gì cho việc này. {agency} kiểm tra điều này trong hồ sơ TANF của mình. Quý vị có thể nhận được một lá thư nói rằng quy định về việc làm của OHP áp dụng cho quý vị. Nếu vậy, hãy báo cho {agency} biết quý vị đang đáp ứng các quy định về việc làm của TANF.',
      proof: 'Kế hoạch JOBS của quý vị, và bất kỳ hồ sơ nào cho thấy quý vị đã tham gia.',
    },
    ohp_postpartum: {
      text: 'Quý vị đã mang thai trong 12 tháng qua. Nếu quý vị có OHP trong thời gian mang thai, quy định về việc làm của OHP có thể không áp dụng cho quý vị trong 12 tháng sau khi thai kỳ kết thúc.',
      claim:
        'Hãy báo cho {agency} biết ngày thai kỳ của quý vị kết thúc. Hãy yêu cầu {agency} kiểm tra xem lúc đó quý vị có OHP hay không.',
      proof: 'Hồ sơ về việc sinh con, hoặc về ngày thai kỳ kết thúc.',
    },
    ohp_foster: {
      text: 'Quý vị ở trong hệ thống chăm sóc nuôi dưỡng (foster care) khi tròn 18 tuổi, lúc đó quý vị có OHP hoặc Medicaid, và quý vị dưới {underAge} tuổi. Điều này có vẻ giúp quý vị được miễn trừ.',
      claim:
        'Quý vị không cần gửi gì cho việc này. {agency} kiểm tra điều này trong hồ sơ của mình. Quý vị có thể nhận được một lá thư nói rằng quy định về việc làm của OHP áp dụng cho quý vị. Nếu vậy, hãy báo cho {agency} biết quý vị đã ở trong foster care lúc 18 tuổi.',
      proof: 'Bất kỳ lá thư hoặc hồ sơ nào cho thấy quý vị đã ở trong foster care lúc 18 tuổi.',
    },
    ohp_snap_work_rule: {
      text: 'Quý vị nhận SNAP, và quy định về việc làm của SNAP có vẻ áp dụng cho quý vị. Những người thuộc nhóm đó có vẻ được miễn trừ khỏi quy định về việc làm của OHP. Điều này chỉ kéo dài trong thời gian quý vị nhận SNAP và quy định về việc làm của SNAP áp dụng cho quý vị.',
      claim:
        'Quý vị không cần gửi gì cho việc này. {agency} kiểm tra điều này trong hồ sơ SNAP của mình. Hãy báo cho {agency} biết ngay nếu SNAP của quý vị ngừng.',
      proof: 'Thư thông báo SNAP mới nhất của quý vị, và giấy tờ chứng minh số giờ mà quý vị giữ cho SNAP.',
    },
    ohp_health_condition: {
      text: 'Quý vị có vấn đề sức khỏe khiến việc làm việc hoặc các việc hằng ngày trở nên khó khăn. Quý vị có thể được tính là “sức khỏe suy yếu về mặt y khoa” (medically frail), đây là một trường hợp miễn trừ. Điều này có thể bao gồm vấn đề về ma túy hoặc rượu trong 5 năm qua. {agency} quyết định điều này.',
      claim:
        'Hãy hỏi {agency} cách để được ghi nhận là sức khỏe suy yếu về mặt y khoa (medically frail). Trong năm 2027, Oregon không yêu cầu giấy xác nhận của bác sĩ.',
      proof:
        'Giấy xác nhận của bác sĩ, y tá hoặc chuyên viên tư vấn của quý vị, nêu rõ vấn đề sức khỏe của quý vị và vấn đề đó hạn chế quý vị như thế nào.',
    },
    ohp_care_disabled: {
      text: 'Quý vị chăm sóc một người khuyết tật. Điều này có thể giúp quý vị được miễn trừ nếu quý vị chăm sóc người đó thường xuyên. Nếu người đó không phải là người trong gia đình và không sống cùng quý vị, quy định yêu cầu 80 giờ chăm sóc mỗi tháng. {agency} quyết định điều này.',
      claim:
        'Hãy báo cho {agency} biết quý vị chăm sóc một người khuyết tật, chăm sóc thường xuyên đến mức nào, và hai người có sống cùng nhau hay không. Hãy hỏi xem điều đó có giúp quý vị được miễn trừ hay không.',
      proof: 'Giấy xác nhận của bác sĩ hoặc người quản lý chăm sóc của người đó, cho biết quý vị là người chăm sóc họ.',
    },
    ohp_recent_release: {
      text: 'Quý vị mới được trả tự do khỏi nhà tù hoặc trại giam cách đây không lâu. Những tháng ngay sau khi được trả tự do được tính là đã đáp ứng. Luật liên bang tính {months} tháng. Oregon xét lại {applying} tháng khi quý vị nộp đơn và {renewing} tháng khi quý vị gia hạn. Điều này không kéo dài mãi.',
      claim: 'Hãy báo cho {agency} biết ngày quý vị được trả tự do.',
      proof: 'Giấy tờ trả tự do của quý vị.',
    },
    ohp_hospital_stay: {
      text: 'Quý vị đã ở trong bệnh viện hoặc cơ sở chăm sóc trong 6 tháng qua. Tiểu bang có thể cho tháng quý vị nằm viện được tính là đã đáp ứng nếu quý vị yêu cầu.',
      claim:
        'Hãy báo cho {agency} biết các ngày quý vị nằm viện. Hãy hỏi xem tháng đó có được bỏ qua hay không.',
      proof: 'Giấy xuất viện của quý vị hoặc một hóa đơn cho thấy các ngày đó.',
    },
    ohp_medical_travel: {
      text: 'Quý vị đã phải đi xa nhà trong thời gian dài để chữa một bệnh nặng. Tiểu bang có thể cho tháng đó được tính là đã đáp ứng nếu quý vị yêu cầu.',
      claim:
        'Hãy báo cho {agency} biết các ngày quý vị vắng nhà để chữa bệnh. Hãy hỏi xem tháng đó có được bỏ qua hay không.',
      proof: 'Thư từ phòng khám hoặc bệnh viện cho thấy các ngày chữa bệnh.',
    },
    ohp_disaster: {
      text: 'Quận của quý vị đang có tình trạng thảm họa hoặc khẩn cấp do liên bang tuyên bố. Tiểu bang có thể cho những tháng đó được tính là đã đáp ứng.',
      claim: 'Hãy hỏi {agency} xem những tháng trong thời gian thảm họa có được bỏ qua hay không.',
      proof: 'Một bản tin hoặc thông báo có nêu tên quận của quý vị và các ngày đó.',
    },
  },
  snap: {
    snap_child: {
      text: 'Quý vị chịu trách nhiệm chăm sóc một trẻ dưới {underAge} tuổi đang sống cùng quý vị. Điều này có vẻ giúp quý vị được miễn trừ.',
      claim: 'Hãy bảo đảm {agency} đã ghi con của quý vị trong hồ sơ SNAP của quý vị, với ngày sinh đúng.',
      proof: 'Giấy khai sinh của con quý vị, hoặc hồ sơ của trường hay hồ sơ y tế cho thấy tuổi và địa chỉ của trẻ.',
    },
    snap_unemployment: {
      text: 'Quý vị nhận trợ cấp thất nghiệp. Điều này có vẻ giúp quý vị được miễn trừ.',
      claim: 'Hãy báo cho {agency} biết quý vị nhận trợ cấp thất nghiệp.',
      proof: 'Thư quyết định trợ cấp thất nghiệp hoặc hồ sơ thanh toán của quý vị.',
    },
    snap_tribal: {
      text: 'Quý vị là thành viên đã ghi danh của một bộ lạc, hoặc quý vị là Người Bản Địa Alaska. Điều này có vẻ giúp quý vị được miễn trừ.',
      claim: 'Hãy báo cho {agency} biết quý vị là thành viên bộ lạc hoặc Người Bản Địa Alaska.',
      proof:
        'Thẻ bộ lạc hoặc thư xác nhận ghi danh bộ lạc của quý vị, hoặc một hồ sơ cho thấy quý vị là Người Bản Địa Alaska.',
    },
    snap_disability_benefits: {
      text: 'Quý vị nhận trợ cấp khuyết tật. Điều đó có vẻ cho thấy quý vị được miễn trừ vì lý do sức khỏe.',
      claim: 'Hãy báo cho {agency} biết quý vị nhận trợ cấp khuyết tật.',
      proof:
        'Thư quyết định trợ cấp (award letter) của quý vị từ Sở An sinh Xã hội, VA, hoặc công ty bảo hiểm của quý vị.',
    },
    snap_student: {
      text: 'Quý vị đang đi học ít nhất nửa thời gian. Điều này có vẻ giúp quý vị được miễn trừ khỏi giới hạn thời gian.',
      claim:
        'Hãy báo cho {agency} biết quý vị là học sinh, sinh viên học ít nhất nửa thời gian. Nếu quý vị học cao đẳng hoặc đại học, hãy hỏi về các quy định khác của SNAP dành cho sinh viên.',
      proof: 'Thư hoặc thời khóa biểu từ trường của quý vị cho thấy quý vị học ít nhất nửa thời gian.',
    },
    snap_treatment: {
      text: 'Quý vị đang tham gia một chương trình điều trị cai nghiện ma túy hoặc rượu. Điều này có vẻ giúp quý vị được miễn trừ.',
      claim: 'Hãy báo cho {agency} biết quý vị đang tham gia một chương trình điều trị.',
      proof: 'Thư từ chương trình điều trị của quý vị cho biết quý vị có tham gia.',
    },
    snap_tanf: {
      text: 'Quý vị nhận TANF và đang đáp ứng các quy định về việc làm của TANF. Điều này có vẻ giúp quý vị được miễn trừ.',
      claim:
        'Hãy báo cho {agency} biết quý vị đang đáp ứng các quy định về việc làm của TANF. Hãy yêu cầu hồ sơ SNAP của quý vị ghi rõ điều đó.',
      proof: 'Kế hoạch JOBS của quý vị, và bất kỳ hồ sơ nào cho thấy quý vị đã tham gia.',
    },
    snap_tribal_ihs: {
      text: 'Quý vị có thể nhận dịch vụ chăm sóc từ các dịch vụ y tế dành cho người bản địa (Indian health services). Quý vị có thể được tính là được miễn trừ. Oregon liệt kê đây là một trường hợp miễn trừ. {agency} quyết định điều này.',
      claim:
        'Hãy báo cho {agency} biết quý vị có thể nhận dịch vụ chăm sóc từ các dịch vụ y tế dành cho người bản địa (Indian health services). Hãy hỏi xem điều đó có giúp quý vị được miễn trừ hay không.',
      proof: 'Thư từ phòng khám y tế dành cho người bản địa của quý vị.',
    },
    snap_health_condition: {
      text: 'Quý vị có vấn đề sức khỏe khiến việc làm việc trở nên khó khăn. Quý vị có thể được miễn trừ nếu một nhà cung cấp dịch vụ y tế nói rằng quý vị không thể làm việc.',
      claim:
        'Hãy xin bác sĩ, y tá hoặc chuyên viên tư vấn của quý vị một giấy xác nhận ngắn nói rằng quý vị không thể làm việc. Hãy đưa giấy đó cho {agency}.',
      proof: 'Một bản sao của giấy xác nhận đó.',
    },
    snap_care_disabled: {
      text: 'Quý vị chăm sóc một người khuyết tật hoặc người bệnh rất nặng. Điều này có thể giúp quý vị được miễn trừ nếu người đó không thể tự chăm sóc bản thân. Người đó không cần phải sống cùng quý vị. {agency} quyết định điều này.',
      claim:
        'Hãy báo cho {agency} biết quý vị chăm sóc người này. Hãy hỏi xem điều đó có giúp quý vị được miễn trừ hay không.',
      proof: 'Giấy xác nhận của bác sĩ hoặc người quản lý chăm sóc của người đó, cho biết quý vị là người chăm sóc họ.',
    },
  },
};

export const COVERAGE_STRINGS_VI: CoverageStrings = {
  /** BCP 47 tag used to write numbers, dollar amounts and dates. */
  locale: 'vi-VN',
  disclaimer:
    'Đây là một ước tính, không phải tư vấn pháp lý. Chỉ ODHS hoặc OHA mới có thể quyết định trường hợp của quý vị. Hãy xác nhận với họ trước khi quý vị hành động.',
  agency: { ohp: 'ODHS', snap: 'ODHS' },
  agencyHelp:
    'ODHS là Oregon Department of Human Services (Sở Dịch vụ Nhân sinh Oregon). OHA là Oregon Health Authority (Cơ quan Y tế Oregon). OHA điều hành OHP.',
  programs: { ohp: 'Chương trình Bảo hiểm Y tế Oregon (OHP)', snap: 'Trợ cấp thực phẩm SNAP' },
  noneOfThese: 'Không có điều nào ở trên',
  questions,
  ruleLabels,
  ruleNotes,
  headlines,
  headlineVariants,
  reasons,
  grounds,
  groundVariants: {
    snap_veteran_rating: {
      text: 'Quý vị là cựu chiến binh có mức xếp hạng khuyết tật của VA. Nếu quý vị nhận trợ cấp khuyết tật của VA, điều đó có thể giúp quý vị được miễn trừ vì lý do sức khỏe. Oregon liệt kê cựu chiến binh có mức xếp hạng ở bất kỳ phần trăm nào là được miễn trừ. {agency} quyết định điều này.',
      claim:
        'Hãy báo cho {agency} biết quý vị là cựu chiến binh có mức xếp hạng của VA. Hãy nói rõ quý vị có nhận tiền trợ cấp của VA hay không.',
      proof: 'Thư về quyền lợi VA của quý vị cho thấy mức xếp hạng và số tiền trợ cấp của quý vị.',
    },
    ohp_other_disability_pay: {
      text: 'Quý vị nhận trợ cấp khuyết tật. Quý vị có thể được tính là “sức khỏe suy yếu về mặt y khoa” (medically frail), đây là một trường hợp miễn trừ. {agency} quyết định điều này dựa trên sức khỏe của quý vị, không chỉ dựa trên khoản trợ cấp.',
      claim:
        'Hãy báo cho {agency} biết quý vị nhận trợ cấp khuyết tật, và vì sao. Hãy yêu cầu được ghi nhận là sức khỏe suy yếu về mặt y khoa (medically frail). Trong năm 2027, Oregon không yêu cầu giấy xác nhận của bác sĩ.',
      proof: 'Thư quyết định trợ cấp (award letter) của quý vị từ VA hoặc công ty bảo hiểm của quý vị.',
    },
    ohp_foster_at_page_age: {
      text: 'Quý vị ở trong hệ thống chăm sóc nuôi dưỡng (foster care) khi tròn 18 tuổi. Luật liên bang áp dụng cho thanh thiếu niên từng được nuôi dưỡng dưới {underAge} tuổi. Trang OHP của Oregon ghi là từ 19 đến {pageAge} tuổi. Vì vậy điều này vẫn có thể giúp quý vị được miễn trừ khi quý vị {pageAge} tuổi.',
      claim:
        'Hãy hỏi {agency} xem trường hợp miễn trừ dành cho thanh thiếu niên từng được nuôi dưỡng (foster care) có còn áp dụng cho quý vị khi quý vị {pageAge} tuổi hay không.',
      proof: 'Bất kỳ lá thư hoặc hồ sơ nào cho thấy quý vị đã ở trong foster care lúc 18 tuổi.',
    },
    ohp_snap_work_rule_open: {
      text: 'Quý vị nhận SNAP. Nếu quy định về việc làm của SNAP áp dụng cho quý vị, quý vị có thể được miễn trừ khỏi quy định về việc làm của OHP. Điều đó chỉ kéo dài trong thời gian quý vị nhận SNAP. Nếu quý vị được miễn trừ khỏi quy định của SNAP, quy định của OHP sẽ áp dụng riêng.',
      claim:
        'Hãy hỏi {agency} xem quy định về việc làm của SNAP có áp dụng cho quý vị hay không. Nếu có, hãy hỏi xem điều đó có giúp quý vị được miễn trừ khỏi cả quy định về việc làm của OHP hay không.',
      proof: 'Thư thông báo SNAP mới nhất của quý vị, và giấy tờ chứng minh số giờ mà quý vị giữ cho SNAP.',
    },
  },
  hardship: {
    pending: 'Oregon chưa cho biết có cho phép điều này hay không.',
    adopted: 'Oregon cho phép điều này.',
  },
  tell: {
    nothing_to_send: 'Hiện tại quý vị không cần gửi gì.',
    answer_any_notice:
      'Nếu quý vị vẫn nhận được một lá thư nói về quy định về việc làm, đừng bỏ qua. Hãy trả lời thư và nói rõ vì sao quy định không áp dụng cho quý vị.',
    tell_pregnant: 'Hãy báo cho {agency} biết quý vị đang mang thai, nếu quý vị chưa báo.',
    tell_medicare: 'Hãy bảo đảm {agency} biết quý vị có Medicare.',
    report_hours: 'Hãy báo cáo số giờ hoặc tiền lương của quý vị khi {agency} yêu cầu, và vào mỗi lần gia hạn.',
    report_drop: 'Hãy báo cho {agency} biết nếu số giờ hoặc tiền lương của quý vị giảm.',
    ohp_tell_2027:
      'Oregon cho biết trong năm 2027 quý vị có thể báo cho {agency} biết một trường hợp miễn trừ phù hợp với quý vị mà không cần gửi bằng chứng. Nếu một thư thông báo yêu cầu bằng chứng, hãy gửi. Trong năm 2028, sẽ có thêm nhiều trường hợp miễn trừ cần bằng chứng.',
    report_both:
      'Hãy báo cáo cả hai điều: số giờ của quý vị và lý do quý vị có thể được miễn trừ. Nếu một điều không được chấp nhận, điều kia vẫn có thể bảo vệ quý vị.',
    backup_hours:
      'Số giờ hoặc tiền lương của quý vị cũng có vẻ đáp ứng quy định. Hãy báo cáo cả những điều đó, để dự phòng.',
    claim_and_work:
      'Hãy xin miễn trừ ngay bây giờ. Đồng thời hãy cố gắng làm cho đủ số giờ, phòng khi việc miễn trừ không được chấp thuận.',
    talk_soon:
      'Hãy sớm gọi điện hoặc đến {agency}. Hãy hỏi những gì được tính cho quý vị, và phải làm gì nếu quý vị không thể đạt đủ số giờ.',
    report_rise: 'Hãy báo cho {agency} biết ngay khi số giờ hoặc tiền lương của quý vị tăng.',
    snap_ground_plan:
      'Đừng chỉ dựa vào SNAP để giữ OHP. Nếu SNAP của quý vị ngừng, quy định về việc làm của OHP sẽ áp dụng riêng cho quý vị. Nếu có thể, hãy cố gắng làm cho đủ cả số giờ của OHP.',
    check_county_list:
      'Vào tháng 1, hãy hỏi {agency} xem quận của quý vị có còn trong danh sách miễn trừ hay không. Sau đó hãy làm lại phần kiểm tra này.',
    missing_answer: 'Hãy trả lời câu hỏi còn thiếu để có kết quả rõ hơn.',
    ask_agency:
      'Hãy hỏi {agency} về câu hỏi còn bỏ ngỏ. Cho đến khi quý vị biết rõ, hãy chuẩn bị như thể quy định áp dụng cho quý vị.',
    confirm: 'Hãy xác nhận kết quả này với {agency}. Chỉ họ mới có thể quyết định trường hợp của quý vị.',
  },
  keep: {
    notices: 'Mọi lá thư {agency} gửi cho quý vị.',
    copies: 'Một bản sao của mọi thứ quý vị gửi đi, kèm ngày quý vị gửi.',
    pay_stubs: 'Phiếu lương, hoặc thư của chủ lao động cho thấy số giờ và tiền lương của quý vị.',
    household_income:
      'Giấy tờ chứng minh thu nhập của hộ gia đình quý vị, như phiếu lương, thư về trợ cấp, bản sao kê ngân hàng, hoặc mẫu khai thuế.',
    hours_log: 'Một bảng ghi đơn giản về số giờ của quý vị cho mỗi tháng.',
    volunteer_note: 'Giấy xác nhận có chữ ký từ nơi quý vị làm tình nguyện, ghi các ngày và số giờ của quý vị.',
    program_record: 'Thư hoặc hồ sơ điểm danh từ chương trình việc làm của quý vị.',
    school_letter: 'Thư hoặc thời khóa biểu từ trường của quý vị cho thấy quý vị học ít nhất nửa thời gian.',
    medicare_card: 'Một bản sao thẻ Medicare của quý vị.',
    pregnancy_note:
      'Giấy xác nhận của bác sĩ hoặc phòng khám của quý vị cho thấy quý vị đang mang thai và ngày dự sinh.',
  },
  timing: {
    ohp_notice_window:
      'Nếu {agency} không thể xác nhận rằng quý vị đáp ứng quy định, {agency} phải gửi cho quý vị một thư thông báo. Khi đó quý vị có {days} ngày, tính từ ngày quý vị nhận được thư, để chứng minh rằng quý vị đáp ứng quy định, hoặc rằng quy định không áp dụng cho quý vị. Thư thông báo được tính là đã nhận sau {receipt} ngày kể từ ngày in trên thư. OHP của quý vị vẫn được giữ trong {days} ngày đó.',
    ohp_data_first:
      '{agency} phải kiểm tra trước các hồ sơ mình đã có, như dữ liệu về tiền lương. Quý vị có thể không cần gửi gì.',
    ohp_lookback_unknown:
      'Quy định được kiểm tra khi quý vị nộp đơn và trước mỗi lần gia hạn. Oregon chưa cho biết sẽ kiểm tra bao nhiêu tháng.',
    ohp_lookback_known:
      'Quy định được kiểm tra khi quý vị nộp đơn và vào mỗi lần gia hạn. Khi quý vị nộp đơn, Oregon kiểm tra tháng trước đó. Khi gia hạn, quý vị cần đáp ứng quy định trong ít nhất {months} tháng trong số {window} tháng trước ngày gia hạn của quý vị.',
    ohp_renewal:
      'Luật liên bang chuyển người lớn thuộc nhóm OHP này sang gia hạn mỗi {months} tháng. Oregon cho biết việc này bắt đầu vào cuối năm 2027. Việc này không áp dụng cho các thành viên là Người Mỹ Bản Địa và Người Bản Địa Alaska.',
    ohp_start_unknown:
      'Luật liên bang quy định các tiểu bang phải bắt đầu áp dụng quy định này chậm nhất vào ngày {federalDate}, trừ khi được cho thêm thời gian. Một tiểu bang có thể chờ muộn nhất đến ngày {latestDate}. Ngày bắt đầu của Oregon chưa được xác nhận.',
    ohp_start_known: 'Oregon bắt đầu áp dụng quy định này vào ngày {date}.',
    ohp_no_closure:
      'Oregon cho biết đến hết ngày {date}, quý vị sẽ không bị mất OHP, hoặc bị từ chối OHP, vì không đáp ứng quy định này. Oregon chưa cho biết điều gì sẽ xảy ra sau ngày đó. Hãy tiếp tục báo cáo, và đọc mọi lá thư.',
    ohp_no_closure_ended:
      'Oregon đã cho biết quý vị sẽ không bị mất OHP, hoặc bị từ chối OHP, vì không đáp ứng quy định này, nhưng chỉ đến hết ngày {date}. Ngày đó đã qua. Hãy hỏi {agency} xem bây giờ điều gì sẽ xảy ra. Hãy tiếp tục báo cáo, và đọc mọi lá thư.',
    ohp_marketplace:
      'Nếu OHP chấm dứt vì quy định này, quý vị có thể không được trợ giúp để trả tiền cho một chương trình bảo hiểm y tế Marketplace. Quý vị có thể nộp đơn xin OHP lại bất cứ lúc nào.',
    snap_three_months:
      'Nếu quý vị không đáp ứng quy định và không được miễn trừ, quý vị chỉ có thể nhận SNAP trong {limitMonths} tháng trong một giai đoạn {windowMonths} tháng. Ở Oregon, giai đoạn hiện tại kéo dài từ ngày {periodStart} đến ngày {periodEnd}.',
    snap_regain:
      'Nếu SNAP ngừng, quý vị có thể nhận lại. Hãy làm việc, làm tình nguyện, hoặc tham gia một chương trình việc làm đủ {hours} giờ trong {days} ngày liên tiếp. Sau đó hãy báo cho {agency} biết. Quý vị cũng có thể nhận lại nếu quý vị trở thành người được miễn trừ.',
    snap_good_cause:
      'Nếu quý vị thiếu giờ trong một thời gian ngắn vì một lý do ngoài khả năng kiểm soát của quý vị, hãy báo cho {agency} biết. Ví dụ như bị bệnh, gia đình có việc khẩn cấp, hoặc không có phương tiện đi lại. Quý vị vẫn có thể được tính là đáp ứng quy định.',
    snap_report_by:
      'Nếu số giờ của quý vị trong một tháng xuống dưới {required} giờ, hãy báo cho {agency} biết chậm nhất là ngày {day} của tháng sau.',
    snap_county_applies: 'Giới hạn thời gian của SNAP đang có hiệu lực tại Quận {county}.',
    ohp_snap_ground_ends:
      'Nếu quý vị không đáp ứng quy định về việc làm của SNAP, SNAP có thể ngừng sau {limitMonths} tháng. Khi đó lý do được miễn trừ khỏi quy định về việc làm của OHP này cũng chấm dứt.',
  },
  options: {
    ohp_more_hours:
      'Hãy làm thêm giờ. Quý vị cần thêm {short} giờ mỗi tháng. Có thể kết hợp số giờ làm việc, làm tình nguyện, và chương trình việc làm để đạt {required} giờ.',
    ohp_income_route:
      'Hoặc có thu nhập hộ gia đình ít nhất {threshold} mỗi tháng trước khi trừ thuế. Khi đó số giờ không còn quan trọng. Tiền lương của vợ hoặc chồng và tiền trợ cấp thất nghiệp có thể được tính.',
    ohp_school_route:
      'Hoặc ghi danh học ít nhất nửa thời gian tại trường trung học, chương trình GED, cao đẳng hoặc đại học, hoặc trường dạy nghề và kỹ thuật.',
    ohp_seasonal_route:
      'Nếu quý vị làm việc theo mùa, tiền lương trung bình của quý vị trong {months} tháng qua có thể được tính thay thế.',
    ohp_hardship_route:
      'Tiểu bang có thể bỏ qua những tháng khó khăn, như khi nằm viện hoặc có thảm họa. Oregon chưa cho biết có làm vậy hay không.',
    ohp_hardship_adopted:
      'Oregon bỏ qua một số tháng khó khăn. Ví dụ như một đêm nằm viện, đi xa trong thời gian dài để chữa bệnh, hoặc có thảm họa tại quận của quý vị. Hãy hỏi {agency}.',
    ohp_ask_exemption:
      'Nếu sức khỏe của quý vị hoặc việc chăm sóc gia đình khiến quý vị khó làm việc, hãy hỏi {agency} xem quý vị có được miễn trừ hay không. Việc chăm sóc một trẻ từ {maxAge} tuổi trở xuống không sống cùng quý vị cũng có thể được tính.',
    snap_more_hours:
      'Làm việc thêm {short} giờ nữa mỗi tháng để đạt {required} giờ. Tức là {weekly} giờ mỗi tuần.',
    snap_mix_route:
      'Có thể kết hợp số giờ làm việc có lương, làm tình nguyện, và chương trình việc làm để đạt {required} giờ.',
    snap_program_route:
      'Hoặc tham gia một chương trình việc làm, như STEP hoặc một chương trình của WorkSource ở Oregon, {required} giờ mỗi tháng. Chỉ tìm việc thôi thì có thể không được tính.',
    snap_workfare_route:
      'Hãy hỏi {agency} về workfare. Trong workfare, quý vị làm việc cho một tổ chức công hoặc phi lợi nhuận để giữ SNAP của mình.',
    snap_income_route:
      'Hoặc kiếm được ít nhất {threshold} mỗi tuần từ việc làm trước khi trừ thuế. Tức là khoảng {monthly} mỗi tháng.',
    snap_income_route_oregon:
      'Hoặc kiếm được ít nhất {threshold} mỗi tuần từ việc làm trước khi trừ thuế. Tức là khoảng {monthly} mỗi tháng. {agency} cho biết {oregon} mỗi tháng là đủ.',
    snap_work_types:
      'Công việc quý vị làm để đổi lấy những thứ như tiền thuê nhà hoặc thực phẩm có thể được tính. Làm tình nguyện cũng được tính, nếu có một lá thư có chữ ký ghi rõ số giờ của quý vị.',
    snap_oregon_pay_route:
      'Trang mạng của {agency} cho biết tiền lương ít nhất {threshold} mỗi tháng cũng có thể đáp ứng quy định. Điều này không có trong quy định liên bang. Hãy hỏi {agency} trước.',
    snap_school_route:
      'Học sinh, sinh viên đi học hoặc tham gia đào tạo ít nhất nửa thời gian được miễn trừ khỏi giới hạn thời gian.',
    snap_discretionary:
      '{agency} có một số ít trường hợp miễn trừ thêm mà cơ quan này có thể cấp. Quý vị không thể tự nhận một trường hợp như vậy, nhưng quý vị có thể hỏi xin.',
    snap_ask_exemption:
      'Nếu sức khỏe của quý vị hoặc việc chăm sóc gia đình khiến quý vị khó làm việc, hãy hỏi {agency} xem quý vị có được miễn trừ hay không.',
  },
  deciders: {
    missing_answer: 'Chúng tôi cần câu trả lời của quý vị cho câu hỏi này: {question}',
    ohp_medicare: 'Quý vị có Medicare hay không. Hãy xem các thẻ bảo hiểm y tế của quý vị, hoặc hỏi {agency}.',
    ohp_seasonal:
      '{agency} có tính việc làm của quý vị là việc làm theo mùa hay không. Nếu có, tiền lương của quý vị trong {months} tháng qua có vẻ đáp ứng quy định.',
    snap_combination:
      '{agency} có cộng số giờ làm việc và số giờ tham gia chương trình việc làm của quý vị với nhau hay không. Cộng lại, quý vị có {total} giờ mỗi tháng.',
    snap_volunteer: '{agency} có tính {hours} giờ làm tình nguyện mỗi tháng của quý vị là việc làm hay không.',
    snap_county:
      'Quý vị sống ở quận nào. {agency} liệt kê các quận sau đây là được miễn trừ khỏi quy định về việc làm của SNAP đến hết ngày {date}: {counties}.',
    snap_county_list:
      'Hiện nay quy định về việc làm của SNAP có áp dụng tại Quận {county} hay không. {agency} đã liệt kê quận này là được miễn trừ đến hết ngày {date}. {agency} chưa công bố danh sách cho năm {nextYear}. Hãy hỏi {agency}.',
    snap_ihs:
      '{agency} có miễn trừ cho quý vị vì quý vị có thể nhận dịch vụ chăm sóc từ các dịch vụ y tế dành cho người bản địa (Indian health services) hay không. Trang SNAP của Oregon liệt kê đây là một trường hợp miễn trừ. Luật liên bang nêu tên các thành viên bộ lạc và không nêu trường hợp này. Hãy yêu cầu {agency} ghi điều này vào hồ sơ của quý vị.',
    snap_oregon_pay:
      '{agency} có tính tiền lương {earnings} mỗi tháng của quý vị là đáp ứng quy định hay không. Trang mạng của {agency} cho biết tiền lương ít nhất {threshold} mỗi tháng có thể đáp ứng quy định. Quy định liên bang thì tính theo số giờ. Hãy yêu cầu {agency} tính tiền lương của quý vị.',
    ohp_postpartum:
      'Quý vị có OHP trong thời gian mang thai hay không. Nếu có, quy định về việc làm của OHP có vẻ không áp dụng cho quý vị vào lúc này. Điều đó kéo dài đến 12 tháng sau khi thai kỳ kết thúc. Hãy báo cho {agency} biết.',
    ohp_snap_rule:
      'Quy định về việc làm của SNAP có áp dụng cho quý vị hay không. Nếu có, quý vị có vẻ được miễn trừ khỏi quy định về việc làm của OHP trong thời gian quý vị nhận SNAP. Nếu {agency} miễn trừ cho quý vị khỏi quy định của SNAP, quy định của OHP sẽ áp dụng riêng.',
    ohp_snap_county:
      'Quy định về việc làm của SNAP có áp dụng tại Quận {county} trong năm {nextYear} hay không. {agency} chưa công bố danh sách đó. Nếu quy định của SNAP áp dụng cho quý vị, quý vị có vẻ được miễn trừ khỏi quy định của OHP trong thời gian quý vị nhận SNAP.',
  },
};
