//------------------------------------------------------------------------------
// multilevel checkbox select
//------------------------------------------------------------------------------
(function ( $ ) {

	$.fn.netgmxCheckTree = function(options) {
		
		var settings = $.extend({
            imgExt         	: '',
            extend:'rozwiń',
            collapse:'zwiń'
        }, options);
		
		return this.each(function() {
	        
	        var self=$(this);
	        
	        $(this).wrap('<div class="netgmx_checktree" />');
	        
	        //$(this).css('display','block');
	        
	        $(this).before('<div class="netgmx_checktree_label">'+$(this).attr('title')+'</div>');
	        
	        $(this).addClass('netgmx_checktree_boxes');
	        
	        
	        // dodanie rozwijania
	        
	        $(this).find('li').each( function(){
	        	
	        	if($(this).children('ul').length>0)
	        	{
	        		$(this).children('ul').before('<a>'+settings.extend+'</a>');
	        		$(this).children('a').mouseup( function(){
	        			
	        			$(this).next('ul').slideToggle( function(){
	        				
	        				if( $(this).is(':visible') )
	        				{
	        					$(this).prev('a').html(settings.collapse);
	        				}
	        				else
	        				{
	        					$(this).prev('a').html(settings.extend);
	        				}
	        				
	        			} );
	        			
	        		} );
	        	}
	        	
	        } );
	        
	        // odznaczanie dzieci gdy zaznaczamy parenta
	        
	        $(this).find('input[type="checkbox"]').change( function(){
	        	
	        	$(this).css('opacity','1');
	        	
	        	if( $(this).is(':checked'))
	        	{
	        		
	        		
	        		
	        		
	        		// dzieci
	        		if( $(this).siblings('ul').length>0 )
	        		{

	        			$(this).siblings('ul').find('input[type="checkbox"]').attr('checked','checked');
	        			$(this).siblings('ul').find('input[type="checkbox"]').prop('checked', true);
	        			
	        			       			
	        		}
	        		
	        		//rodzice
	        		
	        		var ca=$(this).parent().parent().find('input[type="checkbox"]').length;
	        		var sa=$(this).parent().parent().find('input[type="checkbox"]:checked').length;
	        		
	        		if( sa>0 )
	        		{
	        			if(sa==ca)
	        				$(this).parent().parent().parent().children('input[type="checkbox"]').css('opacity','1');
	        			else
	        				$(this).parent().parent().parent().children('input[type="checkbox"]').css('opacity','0.5');
	        				
	        			$(this).parent().parent().parent().children('input[type="checkbox"]').attr('checked','checked');
	        			$(this).parent().parent().parent().children('input[type="checkbox"]').prop('checked', true);
	        			
	        			//$(this).parent().parent().parent().children('input[type="checkbox"]').trigger('change');
	        		}
	        		/*
	        		else
	        		{
	        			$(this).parent().parent().parent().children('input[type="checkbox"]').css('opacity','1');
	        			$(this).parent().parent().parent().children('input[type="checkbox"]').removeAttr('checked');
	        			$(this).parent().parent().parent().children('input[type="checkbox"]').prop('checked', false);
	        		}
	        		*/
	        		
	        	}
	        	else
	        	{
	        		
	        		
	        		
	        		// dzieci
	        		if( $(this).siblings('ul').length>0 )
	        		{
	        			//$(this).siblings('ul').find('input[type="checkbox"]').attr('checked','checked');
	        			//$(this).siblings('ul').find('input[type="checkbox"]').prop('checked', true);	 
	        			
	        			$(this).siblings('ul').find('input[type="checkbox"]').removeAttr('checked');
	        			$(this).siblings('ul').find('input[type="checkbox"]').prop('checked', false);
	        			       			
	        		}
	        		
	        		//rodzice
	        		
	        		var ca=$(this).parent().parent().find('input[type="checkbox"]').length;
	        		var sa=$(this).parent().parent().find('input[type="checkbox"]:checked').length;
	        		
	        		if( sa>0 )
	        		{
	        			if(sa==ca)
	        				$(this).parent().parent().parent().children('input[type="checkbox"]').css('opacity','1');
	        			else
	        				$(this).parent().parent().parent().children('input[type="checkbox"]').css('opacity','0.5');
	        		}
	        		else
	        		{
	        			$(this).parent().parent().parent().children('input[type="checkbox"]').css('opacity','1');
	        			$(this).parent().parent().parent().children('input[type="checkbox"]').removeAttr('checked');
	        			$(this).parent().parent().parent().children('input[type="checkbox"]').prop('checked', false);
	        		}
	        		
	        		
	        	}
	        			
	        	
	        });
	        
	        // odznaczanie parenta gdy zaznaczamy dzieci
	        
	        //reakcja na kliknięcie i dotknięcie po za elementem
	        
	        $('html').on('touchend', function(event){
	         	
	         	self.css('display','none');
	         	
	        } );
	        
	        $(this).parents('.netgmx_checktree').on('touchend', function(event){
	         	
	         	event.stopPropagation();
	         	
	        } );
	        
	        // poprawka po najechaniu
	        
	        $(this).prev('.netgmx_checktree_label').on('mouseenter', function(){
	         	
	         	
	         		self.width( self.prev().outerWidth()  );
	         
	         	
	         } );
	        
	        // reakcja na dotknięcie
	        
	         $(this).prev('.netgmx_checktree_label').on('touchend', function(){
	         	
	         	if(self.css('display')=='block')
	         		self.css('display','none');
	         	else
	         	{
	         		self.css('display','block');
	         		self.width( self.prev().outerWidth()  );
	         	}
	         	
	         } );
	         
	        // reakcja na dotknięcie windows phone
	        
	        if (window.navigator.msPointerEnabled) {
	        	
	        	$('html').on('MSPointerUp', function(event){
	         	
		         	self.css('display','none');
		         	
		        } );
		        
		        $(this).parents('.netgmx_checktree').on('MSPointerUp', function(event){
		         	
		         	event.stopPropagation();
		         	
		        } );
	        	
	        	$(this).prev('.netgmx_checktree_label').on('MSPointerUp', function(){
	         	
		         if(self.css('display')=='block')
		         		self.css('display','none');
		         	else
		         	{
		         		self.css('display','block');
		         		self.width( self.prev().outerWidth()  );
		         	}
		         	
		         } );
	        	
			}
	        
	        //
	        
	        var str='';
			$(this).find('input[type="checkbox"]:checked').each( function(){
				str+=$(this).next('span').html()+', ';
			} );
			
			if(str=='')
				$(this).prev('.netgmx_checktree_label').html( '<span>'+$(this).attr('title')+'</span>' );
			else        
	        	$(this).prev('.netgmx_checktree_label').html('<span>'+str+'</span>');
	        
	        if(settings.imgExt!='')
	       		$(this).prev('.netgmx_checktree_label').append('<img src="'+settings.imgExt+'" alt="" style="position:absolute;top:10px;right:5px;">');
	        
	        $(this).change(function() {
	        	
	        	var st='';
				$(this).find('input[type="checkbox"]:checked').each( function(){
					st+=$(this).next('span').html()+', ';
				} );
				
				if(st=='')
					$(this).prev('.netgmx_checktree_label').html( '<span>'+$(this).attr('title')+'</span>' );
				else        
		        	$(this).prev('.netgmx_checktree_label').html( '<span>'+st+'</span>');
		        	
		        if(settings.imgExt!='')
	       			$(this).prev().append('<img src="'+settings.imgExt+'" alt="" style="position:absolute;top:10px;right:5px;">');
	        	
	        });
	        
	        jQuery(document).ready(function() {
				self.width( self.prev().outerWidth()  );
			});
	        
	        jQuery(window).load(function() {
				self.width( self.prev().outerWidth()  );
			});
			
			jQuery(window).resize(function() {
				self.width( self.prev().outerWidth()  );
			});
	        
	        
	        
	    });
	    
	
	};

}( jQuery ));

//------------------------------------------------------------------------------