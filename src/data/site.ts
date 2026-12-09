interface SiteConfig {
  coordinates: {
    latitude: string
    longitude: string
  }
  linkedinCompanyUrl: string
  linkedinPersonalUrl: string
  githubUrl: string
  googleBusinessUrl: string
}

export const siteConfig: SiteConfig = {
  coordinates: {
    latitude: '43.7382° N',
    longitude: '1.0476° W',
  },
  linkedinCompanyUrl: 'https://fr.linkedin.com/company/nacodev',
  linkedinPersonalUrl: 'https://www.linkedin.com/in/nicolas-freche-medina-55998442/',
  githubUrl: 'https://github.com/NicolasFrecheMedina',
  googleBusinessUrl: 'https://www.google.com/maps/place/Naco+Dev/@43.737965,-1.04759,17z/data=!4m7!3m6!1s0xd56a7282a4fab19:0xe5b9a2448fd9a4c5!8m2!3d43.737965!4d-1.04759!10e1!16s%2Fg%2F11ld9cmftz',
}
