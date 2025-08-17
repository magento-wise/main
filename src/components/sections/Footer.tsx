
const Footer = () => {
  return <footer className="py-16 bg-black/50">
      <div className="container mx-auto px-6">
        <div className="text-center mb-8">
          <div className="text-3xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent mb-4">
            AuthorityRank
          </div>
          <p className="text-gray-300 text-lg mb-6">Building authority through AI-powered content automation</p>
          
          <div className="flex justify-center gap-8 text-gray-400 text-sm mb-6">
            <span>About</span>
            <span>•</span>
            <span>Pricing</span>
            <span>•</span>
            <span>Docs</span>
            <span>•</span>
            <span>Contact</span>
          </div>
        </div>
        
        <div className="text-center text-gray-500 text-sm">
          <p>© 2024 AuthorityRank by YGL Living Well LTD. All rights reserved.</p>
        </div>
      </div>
    </footer>;
};
export default Footer;
